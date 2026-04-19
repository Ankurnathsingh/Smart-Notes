# ✨ Smart Notes – AI Summarizer with Voice

Smart Notes is a clean, and intuitive web application designed to help users quickly jot down notes, generate concise AI summaries, and convert those summaries into natural-sounding speech. The application allows users to persist their notes, summaries, and audio directly to a local SQLite database for easy access and playback later.

## 🚀 Features

- **Note Input**: Write your thoughts in a modern, responsive user interface.
- **AI Summarization**: Instantly generate clear, concise bullet points from your raw notes using Gemini AI.
- **Voice Synthesis**: Convert your AI-generated summaries into high-quality, natural-sounding audio using ElevenLabs.
- **Save & Playback**: Save your original notes, AI summaries, and generated MP3 audio files. Browse past notes seamlessly and replay the audio directly from the UI via an interactive modal.
- **Delete Notes**: Easily remove unwanted notes (and their associated audio files) with a single click to keep your workspace tidy.

## 🛠️ Technologies Used

- **Backend Framework**: Python, Flask
- **Database**: SQLite paired with Flask-SQLAlchemy
- **Frontend**: HTML5, Vanilla CSS, Bootstrap 5, Vanilla JavaScript (Fetch API)
- **AI Integration**: Google Gemini API
- **Text-to-Speech**: ElevenLabs API

---

## 💻 How to Run Locally

Follow these precise steps to set up and run the application on your local machine.

### 1. Open the Project Directory
Navigate into the project directory where your files are located:
```bash
cd aihackfest
```

### 2. Set Up Environment Variables (API Keys)
The application heavily relies on API keys from Google and ElevenLabs to function correctly. 
Open the `.env` file in the root directory and replace the placeholder values with your actual, valid API keys:

```env
GEMINI_API_KEY='your_gemini_api_key_here'
ELEVENLABS_API_KEY='your_elevenlabs_api_key_here'
```
*(You can get a Gemini key from Google AI Studio and an ElevenLabs key from your ElevenLabs dashboard).*

### 3. Install Dependencies
Ensure you have Python installed. It is highly recommended to use a virtual environment. Once set up, run the following command to install all the required Python packages (including Flask, SQLAlchemy, generativeai, and elevenlabs):

```bash
pip install -r requirements.txt
```

### 4. Customizing Models and Voices
If you wish to change the AI models or the voice character used for speech synthesis, you can easily do so in the `backend/controller.py` file.

- **Change Gemini Model**: 
  Locate the `/summarize` route. Look for the line `model = genai.GenerativeModel('gemini-3-flash-preview')` and update the string to your preferred model (e.g., `gemini-pro` or `gemini-1.5-flash`).
  
- **Change ElevenLabs Voice ID**: 
  Locate the `/voice` and `/save` routes. Look for `voice_id="bcF46h1LPVmESUL5Jio3"` and replace the ID string with any voice ID from the [ElevenLabs Voice Library](https://elevenlabs.io/app/voice-library).

### 5. Run the Application
Start the Flask development server by running:

```bash
python app.py
```
*(Note: Upon your first launch, the server will automatically generate the local `notes.db` database and the `static/audio/` directory.)*

### 6. Start Using the App!
Open your preferred web browser and navigate to:
**[http://127.0.0.1:5000](http://127.0.0.1:5000)**

- Type a note in the left panel.
- Click **Summarize** to get an AI-generated summary.
- Click **Listen** to hear the summary spoken aloud.
- Click **Save** to persist the note, summary, and audio file.
- Click **View Note** on any past note card to review the content and replay the audio!

---
*Built with ❤️ for the AI Hackathon.*
