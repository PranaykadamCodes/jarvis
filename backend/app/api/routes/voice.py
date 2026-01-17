from fastapi import APIRouter, UploadFile, File, HTTPException
from tempfile import NamedTemporaryFile
import subprocess
import os
from starlette.responses import FileResponse
import shutil
import speech_recognition as sr
import pyttsx3
import wikipedia
import pywhatkit as pwk
import pyaudio
import wave
import threading
import time
from pydantic import BaseModel
from app.core.config import settings

try:
    # Import lazily; environment may not have it installed yet
    from google.cloud import texttospeech as google_tts  # type: ignore
except Exception:  # pragma: no cover - optional dependency
    google_tts = None  # type: ignore

try:
    from TTS.api import TTS  # type: ignore
except Exception:
    TTS = None  # type: ignore

try:
    from elevenlabs import ElevenLabs  # type: ignore
except Exception:
    ElevenLabs = None  # type: ignore

router = APIRouter()


@router.post("/stt")
async def stt(file: UploadFile = File(...)) -> dict:
    if not file.content_type.startswith("audio/"):
        raise HTTPException(status_code=400, detail="Invalid file type. Please upload an audio file.")

    # Save uploaded audio to temporary file
    with NamedTemporaryFile(delete=False, suffix=os.path.splitext(file.filename or "audio")[1]) as tmp_in:
        content = await file.read()
        tmp_in.write(content)
        tmp_in_path = tmp_in.name

    try:
        # Convert audio to WAV format using PyAudio for better compatibility
        converted_path = tmp_in_path.replace(os.path.splitext(tmp_in_path)[1], "_converted.wav")
        
        try:
            # Try to convert using PyAudio
            audio = pyaudio.PyAudio()
            
            # Read the original file
            with open(tmp_in_path, 'rb') as f:
                audio_data = f.read()
            
            # For now, we'll use the original file if conversion fails
            # In a production environment, you'd implement proper audio format conversion
            converted_path = tmp_in_path
            
        except Exception:
            # Fallback to original file
            converted_path = tmp_in_path

        # Use SpeechRecognition with Google's API (free)
        r = sr.Recognizer()
        
        # Configure recognizer for better accuracy
        r.energy_threshold = 300
        r.dynamic_energy_threshold = True
        r.pause_threshold = 0.8
        r.phrase_threshold = 0.3
        r.non_speaking_duration = 0.8
        
        with sr.AudioFile(converted_path) as source:
            # Adjust for ambient noise
            r.adjust_for_ambient_noise(source, duration=0.5)
            audio = r.record(source)
        
        # Try Google Speech Recognition first, fallback to other engines
        try:
            text = r.recognize_google(audio, language='en-US')
        except sr.UnknownValueError:
            # Fallback to whisper-ctranslate2 if Google fails
            base = os.path.splitext(os.path.basename(converted_path))[0]
            out_dir = "/tmp"
            transcript_path = os.path.join(out_dir, f"{base}.txt")
            
            subprocess.run(
                f"whisper-ctranslate2 {converted_path} --model tiny --device cpu --output_dir {out_dir} --verbose False",
                shell=True,
                check=True,
            )
            text = ""
            if os.path.exists(transcript_path):
                with open(transcript_path, "r") as f:
                    text = f.read()
                # Clean up whisper output file
                try:
                    os.remove(transcript_path)
                except Exception:
                    pass
        
        return {"text": text.strip()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Speech recognition failed: {str(e)}")
    finally:
        try:
            os.remove(tmp_in_path)
            if converted_path != tmp_in_path and os.path.exists(converted_path):
                os.remove(converted_path)
        except Exception:
            pass


class TextPayload(BaseModel):
    text: str

@router.post("/tts")
async def tts(payload: TextPayload):
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="No text provided for TTS.")

    # Save to temporary file
    with NamedTemporaryFile(delete=False, suffix=".wav") as tmp_out:
        out_path = tmp_out.name

    try:
        # Use ElevenLabs TTS only
        print(f"ElevenLabs available: {ElevenLabs is not None}")
        print(f"API key available: {bool(settings.elevenlabs_api_key)}")
        print(f"Voice ID: {settings.elevenlabs_voice_id}")
        
        if ElevenLabs is not None and settings.elevenlabs_api_key:
            try:
                client = ElevenLabs(api_key=settings.elevenlabs_api_key)
                print("ElevenLabs client created successfully")
                
                audio = client.generate(
                    text=text,
                    voice=settings.elevenlabs_voice_id,
                    model=settings.elevenlabs_model,
                    voice_settings={
                        "stability": settings.elevenlabs_stability,
                        "similarity_boost": settings.elevenlabs_similarity_boost
                    }
                )
                print("ElevenLabs audio generated successfully")
                
                # Save audio to file
                with open(out_path, "wb") as f:
                    for chunk in audio:
                        f.write(chunk)
                
                print(f"Audio saved to: {out_path}")
                print(f"File size: {os.path.getsize(out_path) if os.path.exists(out_path) else 0}")
                
                if os.path.exists(out_path) and os.path.getsize(out_path) > 0:
                    filename = os.path.basename(out_path) or "speech.wav"
                    return FileResponse(out_path, media_type="audio/wav", filename=filename)
            except Exception as e:
                print(f"ElevenLabs error: {e}")
                raise
        
        # Fallback to espeak if ElevenLabs fails
        if False:  # Disabled Coqui TTS
            try:
                tts = TTS(model_name=settings.coqui_tts_model)
                # Optional: select speaker for multi-speaker models
                speaker = settings.coqui_tts_speaker
                speed = float(settings.coqui_tts_speed or 1.0)
                kwargs = {"file_path": out_path, "text": text, "speed": speed}
                if speaker:
                    kwargs["speaker"] = speaker
                # Some models accept sample_rate; only pass if defined
                if settings.coqui_tts_sample_rate:
                    kwargs["sample_rate"] = int(settings.coqui_tts_sample_rate)
                # Coqui API expects positional in some versions; handle robustly
                try:
                    tts.tts_to_file(text=text, file_path=out_path, speaker=speaker, speed=speed)
                except TypeError:
                    # Fallback without speaker if unsupported
                    tts.tts_to_file(text=text, file_path=out_path, speed=speed)

                if os.path.exists(out_path) and os.path.getsize(out_path) > 0:
                    filename = os.path.basename(out_path) or "speech.wav"
                    return FileResponse(out_path, media_type="audio/wav", filename=filename)
            except Exception:
                pass

        # Disabled all other TTS engines - ElevenLabs only
        if False:  # Disabled Coqui CLI
            pass

        if False:  # Disabled Google TTS
            try:
                creds_path_to_cleanup = None
                # Allow passing raw JSON through env var setting
                if settings.google_tts_credentials_json:
                    creds_value = settings.google_tts_credentials_json
                    if creds_value.strip().startswith("{"):
                        # Raw JSON; write to temp file and point env to it
                        with NamedTemporaryFile(delete=False, suffix=".json") as cred_tmp:
                            cred_tmp.write(creds_value.encode("utf-8"))
                            creds_path_to_cleanup = cred_tmp.name
                            os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = cred_tmp.name
                    else:
                        # Assume it's a path
                        os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = creds_value

                client = google_tts.TextToSpeechClient()

                input_text = google_tts.SynthesisInput(text=text)

                language_code = settings.google_tts_language_code or "en-US"
                voice_name = settings.google_tts_voice_name or "en-US-Neural2-D"  # male
                voice = google_tts.VoiceSelectionParams(
                    language_code=language_code,
                    name=voice_name,
                )

                # LINEAR16 corresponds to WAV PCM
                audio_config = google_tts.AudioConfig(
                    audio_encoding=google_tts.AudioEncoding.LINEAR16,
                    speaking_rate=float(settings.google_tts_speaking_rate or 1.0),
                    pitch=float(settings.google_tts_pitch or 0.0),
                )

                response = client.synthesize_speech(
                    request={"input": input_text, "voice": voice, "audio_config": audio_config}
                )

                with open(out_path, "wb") as out_f:
                    out_f.write(response.audio_content)

                # Clean up temp credentials file if created
                if creds_path_to_cleanup and os.path.exists(creds_path_to_cleanup):
                    try:
                        os.remove(creds_path_to_cleanup)
                    except Exception:
                        pass

                # Verify Google TTS succeeded
                if os.path.exists(out_path) and os.path.getsize(out_path) > 0:
                    filename = os.path.basename(out_path) or "speech.wav"
                    return FileResponse(out_path, media_type="audio/wav", filename=filename)
            except Exception:
                # Fall through to local engines
                pass

        # Use pyttsx3 with enhanced configuration
        engine = pyttsx3.init()
        
        # Configure voice properties with better settings
        voices = engine.getProperty('voices')
        if voices:
            # Try to use a female voice if available, with preference for natural-sounding voices
            preferred_voices = ['zira', 'hazel', 'susan', 'female']
            for preferred in preferred_voices:
                for voice in voices:
                    if preferred in voice.name.lower():
                        engine.setProperty('voice', voice.id)
                        break
                else:
                    continue
                break
        
        # Enhanced speech settings
        engine.setProperty('rate', 180)  # Slightly faster speech rate
        engine.setProperty('volume', 0.95)  # Higher volume level
        
        # Save to file with better audio quality
        engine.save_to_file(text, out_path)
        
        # Use threading to ensure proper audio generation
        def generate_audio():
            engine.runAndWait()
        
        audio_thread = threading.Thread(target=generate_audio)
        audio_thread.start()
        audio_thread.join(timeout=10)  # Wait up to 10 seconds
        
        # ElevenLabs failed, return error
        raise HTTPException(status_code=500, detail="ElevenLabs TTS failed - no fallback available")
        
        # Verify file exists and has content before returning
        if not os.path.exists(out_path) or os.path.getsize(out_path) == 0:
            raise HTTPException(status_code=500, detail="TTS file generation failed")
        
        # Optional: Enhance audio quality using PyAudio
        try:
            enhanced_path = out_path.replace('.wav', '_enhanced.wav')
            audio = pyaudio.PyAudio()
            
            # Read the generated audio file
            with wave.open(out_path, 'rb') as wav_file:
                frames = wav_file.readframes(wav_file.getnframes())
                sample_rate = wav_file.getframerate()
                channels = wav_file.getnchannels()
                sample_width = wav_file.getsampwidth()
            
            # Write enhanced audio (for now, just copy - in production you'd add audio processing)
            with wave.open(enhanced_path, 'wb') as enhanced_file:
                enhanced_file.setnchannels(channels)
                enhanced_file.setsampwidth(sample_width)
                enhanced_file.setframerate(sample_rate)
                enhanced_file.writeframes(frames)
            
            # Use enhanced file if it was created successfully
            if os.path.exists(enhanced_path) and os.path.getsize(enhanced_path) > 0:
                out_path = enhanced_path
                
        except Exception:
            # Continue with original file if enhancement fails
            pass
        
        filename = os.path.basename(out_path) or "speech.wav"
        return FileResponse(out_path, media_type="audio/wav", filename=filename)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS failed: {str(e)}")
    finally:
        # Note: Don't clean up the file here as FileResponse needs it
        # The file will be cleaned up by the system after the response is sent
        pass
