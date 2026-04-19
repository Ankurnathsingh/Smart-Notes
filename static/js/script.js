document.addEventListener('DOMContentLoaded', () => {
    const noteInput = document.getElementById('noteInput');
    const summaryOutput = document.getElementById('summaryOutput');
    const btnSummarize = document.getElementById('btnSummarize');
    const btnListen = document.getElementById('btnListen');
    const btnSave = document.getElementById('btnSave');
    const spinnerSummarize = document.getElementById('spinnerSummarize');
    const spinnerListen = document.getElementById('spinnerListen');
    const audioPlayer = document.getElementById('audioPlayer');
    const savedNotesList = document.getElementById('savedNotesList');

    let currentSummary = '';

    // Fetch and display saved notes on load
    fetchNotes();

    // Summarize Note
    btnSummarize.addEventListener('click', async () => {
        const text = noteInput.value.trim();
        if (!text) {
            alert('Please enter some text to summarize.');
            return;
        }

        // UI State
        btnSummarize.disabled = true;
        spinnerSummarize.classList.remove('d-none');
        summaryOutput.innerHTML = '<span class="text-muted">Generating summary...</span>';
        btnListen.disabled = true;

        try {
            const response = await fetch('/summarize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text })
            });

            const data = await response.json();

            if (response.ok) {
                currentSummary = data.summary;
                summaryOutput.innerHTML = `<div class="text-dark">${currentSummary}</div>`;
                btnListen.disabled = false;
            } else {
                summaryOutput.innerHTML = `<span class="text-danger">Error: ${data.error}</span>`;
            }
        } catch (error) {
            summaryOutput.innerHTML = `<span class="text-danger">Failed to connect to server.</span>`;
        } finally {
            btnSummarize.disabled = false;
            spinnerSummarize.classList.add('d-none');
        }
    });

    // Listen to Summary
    btnListen.addEventListener('click', async () => {
        if (!currentSummary) return;

        // UI State
        btnListen.disabled = true;
        spinnerListen.classList.remove('d-none');

        try {
            const response = await fetch('/voice', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: currentSummary })
            });

            if (response.ok) {
                const audioBlob = await response.blob();
                const audioUrl = URL.createObjectURL(audioBlob);
                audioPlayer.src = audioUrl;
                audioPlayer.play();
            } else {
                const data = await response.json();
                alert(`Error: ${data.error}`);
            }
        } catch (error) {
            alert('Failed to generate audio.');
        } finally {
            btnListen.disabled = false;
            spinnerListen.classList.add('d-none');
        }
    });

    // Save Note
    btnSave.addEventListener('click', async () => {
        const content = noteInput.value.trim();
        if (!content) {
            alert('Cannot save an empty note.');
            return;
        }

        btnSave.disabled = true;
        btnSave.innerHTML = '⏳ Saving...';

        try {
            const response = await fetch('/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content, summary: currentSummary })
            });

            if (response.ok) {
                const newNote = await response.json();
                prependNoteToUI(newNote);

                // Reset inputs after saving
                noteInput.value = '';
                summaryOutput.innerHTML = '<span class="text-muted">Your summary will appear here...</span>';
                currentSummary = '';
                btnListen.disabled = true;
            } else {
                const data = await response.json();
                alert(`Error saving note: ${data.error}`);
            }
        } catch (error) {
            alert('Failed to save note.');
        } finally {
            btnSave.disabled = false;
            btnSave.innerHTML = ' Save';
        }
    });

    // Fetch Notes Function
    async function fetchNotes() {
        try {
            const response = await fetch('/notes');
            if (response.ok) {
                const notes = await response.json();
                savedNotesList.innerHTML = '';
                if (notes.length === 0) {
                    savedNotesList.innerHTML = '<div class="col-12"><p class="text-muted">No notes saved yet.</p></div>';
                } else {
                    notes.forEach(note => prependNoteToUI(note, false));
                }
            }
        } catch (error) {
            console.error('Error fetching notes:', error);
            savedNotesList.innerHTML = '<div class="col-12"><p class="text-danger">Failed to load notes.</p></div>';
        }
    }

    // Add Note to UI
    function prependNoteToUI(note, prepend = true) {
        // Remove "No notes" message if it exists
        const noNotesMsg = savedNotesList.querySelector('p.text-muted');
        if (noNotesMsg && noNotesMsg.textContent.includes('No notes')) {
            savedNotesList.innerHTML = '';
        }

        const date = new Date(note.created_at).toLocaleString(undefined, {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });

        // Summary will be shown in modal instead of in the card directly

        const noteHtml = `
            <div class="col-md-6 col-lg-4">
                <div class="card h-100 shadow-sm border-0 note-card card-hover">
                    <div class="card-body d-flex flex-column">
                        <p class="note-date mb-2">🕒 ${date}</p>
                        <p class="card-text mb-3 flex-grow-1" style="max-height: 4.5em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;">
                            ${note.content}
                        </p>
                        <div class="d-flex gap-2 mt-auto">
                            <button class="btn btn-sm btn-outline-primary flex-grow-1 btn-view-note" 
                                data-content="${encodeURIComponent(note.content)}" 
                                data-summary="${encodeURIComponent(note.summary || '')}"
                                data-audio="${note.audio_file || ''}">
                                 View Note
                            </button>
                            <button class="btn btn-sm btn-outline-danger btn-delete-note" data-id="${note.id}">
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        if (prepend) {
            savedNotesList.insertAdjacentHTML('afterbegin', noteHtml);
        } else {
            savedNotesList.insertAdjacentHTML('beforeend', noteHtml);
        }

        // Attach event listeners to new buttons
        const newButtons = savedNotesList.querySelectorAll('.btn-view-note');
        // If prepending, attach to the first button. If appending, attach to the last.
        const targetBtn = prepend ? newButtons[0] : newButtons[newButtons.length - 1];

        targetBtn.addEventListener('click', (e) => {
            const btn = e.currentTarget;
            const content = decodeURIComponent(btn.getAttribute('data-content'));
            const summary = decodeURIComponent(btn.getAttribute('data-summary'));
            const audioFile = btn.getAttribute('data-audio');

            document.getElementById('modalNoteContent').textContent = content;
            document.getElementById('modalNoteSummary').textContent = summary || 'No summary available.';

            const audioContainer = document.getElementById('modalAudioContainer');
            const audioPlayer = document.getElementById('modalAudioPlayer');

            if (audioFile) {
                audioPlayer.src = '/static/audio/' + audioFile;
                audioContainer.classList.remove('d-none');
            } else {
                audioPlayer.src = '';
                audioContainer.classList.add('d-none');
            }

            const noteModalElement = document.getElementById('noteModal');
            const noteModal = new bootstrap.Modal(noteModalElement);

            // Stop audio when modal is closed
            noteModalElement.addEventListener('hidden.bs.modal', function () {
                audioPlayer.pause();
                audioPlayer.currentTime = 0;
            }, { once: true });

            noteModal.show();
        });

        // Attach event listener for delete button
        const newDeleteBtns = savedNotesList.querySelectorAll('.btn-delete-note');
        const targetDeleteBtn = prepend ? newDeleteBtns[0] : newDeleteBtns[newDeleteBtns.length - 1];

        targetDeleteBtn.addEventListener('click', async (e) => {
            const btn = e.currentTarget;
            const noteId = btn.getAttribute('data-id');
            const cardElement = btn.closest('.col-md-6');

            if (!confirm('Are you sure you want to delete this note?')) return;

            btn.disabled = true;
            btn.innerHTML = '⏳...';

            try {
                const response = await fetch(`/delete/${noteId}`, {
                    method: 'DELETE'
                });

                if (response.ok) {
                    cardElement.remove();

                    // Show empty message if no notes left
                    if (savedNotesList.children.length === 0) {
                        savedNotesList.innerHTML = '<div class="col-12"><p class="text-muted">No notes saved yet.</p></div>';
                    }
                } else {
                    const data = await response.json();
                    alert(`Error: ${data.error}`);
                    btn.disabled = false;
                    btn.innerHTML = ' Delete';
                }
            } catch (error) {
                alert('Failed to delete note.');
                btn.disabled = false;
                btn.innerHTML = ' Delete';
            }
        });
    }
});
