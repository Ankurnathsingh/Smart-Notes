import os
import uuid
import requests
from flask import Blueprint, request, jsonify, render_template, Response, current_app
import google.generativeai as genai
from elevenlabs.client import ElevenLabs
from backend.models import db, Note

main = Blueprint('main', __name__)

@main.route('/')
def index():
    return render_template('index.html')

@main.route('/summarize', methods=['POST'])
def summarize():
    data = request.get_json()
    note_text = data.get('text', '')
    
    if not note_text:
        return jsonify({'error': 'No text provided'}), 400
    
    gemini_key = os.getenv("GEMINI_API_KEY")
    if not gemini_key or gemini_key == 'your_gemini_api_key_here':
        return jsonify({'error': 'Gemini API key not configured'}), 500
        
    try:
        genai.configure(api_key=gemini_key)
        # Using gemini-pro for fast text generation
        model = genai.GenerativeModel('gemini-3-flash-preview')
        prompt = f"Summarize the following text clearly in 3-5 concise bullet points. Provide plain text only. Do NOT use markdown, asterisks, bolding, or any special formatting characters:\n\n{note_text}"
        response = model.generate_content(prompt)
        return jsonify({'summary': response.text})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@main.route('/voice', methods=['POST'])
def voice():
    data = request.get_json()
    summary_text = data.get('text', '').strip()

    if not summary_text:
        return jsonify({'error': 'No text provided'}), 400

    elevenlabs_key = os.getenv("ELEVENLABS_API_KEY")
    if not elevenlabs_key:
        return jsonify({'error': 'ElevenLabs API key not configured'}), 500

    try:
        client = ElevenLabs(api_key=elevenlabs_key)
        
        audio_generator = client.text_to_speech.convert(
            text=summary_text,
            voice_id="bcF46h1LPVmESUL5Jio3",  # Mentor
            model_id="eleven_multilingual_v2",
            output_format="mp3_44100_128",
        )
        
        # Convert generator to bytes
        audio_bytes = b"".join(audio_generator)
        
        return Response(
            audio_bytes,
            mimetype="audio/mpeg",
            headers={
                "Content-Disposition": "inline; filename=summary.mp3"
            }
        )
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@main.route('/save', methods=['POST'])
def save():
    data = request.get_json()
    content = data.get('content', '')
    summary = data.get('summary', '')
    
    if not content:
        return jsonify({'error': 'Note content is required'}), 400
        
    audio_filename = None
    
    # Try to generate audio if summary exists
    if summary:
        elevenlabs_key = os.getenv("ELEVENLABS_API_KEY")
        if elevenlabs_key:
            try:
                client = ElevenLabs(api_key=elevenlabs_key)
                audio_generator = client.text_to_speech.convert(
                    text=summary,
                    voice_id="bcF46h1LPVmESUL5Jio3",
                    model_id="eleven_multilingual_v2",
                    output_format="mp3_44100_128",
                )
                audio_bytes = b"".join(audio_generator)
                
                # Save audio to static/audio directory
                filename = f"{uuid.uuid4().hex}.mp3"
                # using current_app.root_path to get correct path
                audio_dir = os.path.join(current_app.root_path, 'static', 'audio')
                os.makedirs(audio_dir, exist_ok=True)
                
                filepath = os.path.join(audio_dir, filename)
                with open(filepath, 'wb') as f:
                    f.write(audio_bytes)
                    
                audio_filename = filename
            except Exception as e:
                # We can log this but still save the note without audio
                print(f"Error generating audio for save: {e}")

    try:
        new_note = Note(content=content, summary=summary, audio_file=audio_filename)
        db.session.add(new_note)
        db.session.commit()
        return jsonify(new_note.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@main.route('/notes', methods=['GET'])
def get_notes():
    try:
        notes = Note.query.order_by(Note.created_at.desc()).all()
        return jsonify([note.to_dict() for note in notes])
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@main.route('/delete/<int:note_id>', methods=['DELETE'])
def delete_note(note_id):
    try:
        note = Note.query.get(note_id)
        if not note:
            return jsonify({'error': 'Note not found'}), 404
            
        # Delete associated audio file if it exists
        if note.audio_file:
            audio_path = os.path.join(current_app.root_path, 'static', 'audio', note.audio_file)
            if os.path.exists(audio_path):
                os.remove(audio_path)
                
        db.session.delete(note)
        db.session.commit()
        return jsonify({'success': True, 'message': 'Note deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
