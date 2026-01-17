from fastapi import APIRouter, HTTPException
import httpx
import json
from datetime import datetime
from app.core.config import settings
from pydantic import BaseModel
import os
import subprocess
import tempfile
import random
import wikipedia
import pywhatkit as pwk
import pyttsx3
import threading
from typing import List
import re as _re

try:
    from google.cloud import texttospeech as google_tts  # type: ignore
except Exception:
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

class ChatMessage(BaseModel):
    message: str
    speechEnabled: bool = True
    useGemini: bool = False

class ChatResponse(BaseModel):
    response: str
    audioUrl: str | None = None

async def handle_general_queries(message: str) -> str:
    """Handle common queries like time, jokes, weather, etc."""
    import re
    message_lower = message.lower()
    
    # Time queries
    if any(word in message_lower for word in ["time", "what time", "current time", "clock"]):
        now = datetime.now()
        return f"The current time is {now.strftime('%I:%M %p on %B %d, %Y')}."
    
    # Date queries
    if any(word in message_lower for word in ["date", "today", "what date", "what day"]):
        now = datetime.now()
        return f"Today is {now.strftime('%A, %B %d, %Y')}."
    
    # Math queries (must be before Wikipedia search)
    if any(word in message_lower for word in ["calculate", "math", "add", "subtract", "multiply", "divide", "plus", "minus", "times"]) or re.search(r'\d+\s*[+\-*/]\s*\d+', message):
        try:
            # Find numbers and basic operators
            math_pattern = r'(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)'
            match = re.search(math_pattern, message)
            if match:
                num1, op, num2 = match.groups()
                num1, num2 = float(num1), float(num2)
                if op == '+':
                    result = num1 + num2
                elif op == '-':
                    result = num1 - num2
                elif op == '*':
                    result = num1 * num2
                elif op == '/':
                    result = num1 / num2 if num2 != 0 else "Error: Division by zero"
                return f"The answer is {result}"
        except:
            pass
        return "I can help with basic math! Try asking something like 'What is 5 + 3?' or 'Calculate 10 * 4'"

    # Joke requests
    if any(word in message_lower for word in ["joke", "funny", "laugh", "humor", "tell me a joke", "make me laugh"]):
        jokes = [
            "Why don't scientists trust atoms? Because they make up everything!",
            "Why did the scarecrow win an award? He was outstanding in his field!",
            "Why don't eggs tell jokes? They'd crack each other up!",
            "What do you call a fake noodle? An impasta!",
            "Why did the math book look so sad? Because it had too many problems!",
            "What do you call a bear with no teeth? A gummy bear!",
            "Why don't skeletons fight each other? They don't have the guts!",
            "What do you call a fish wearing a bowtie? So-fish-ticated!",
            "Why did the coffee file a police report? It got mugged!",
            "What do you call a dinosaur that crashes his car? Tyrannosaurus Wrecks!",
            "Why don't scientists trust stairs? Because they're always up to something!",
            "What do you call a can opener that doesn't work? A can't opener!"
        ]
        import random
        return f"Here's a joke for you: {random.choice(jokes)}"
    
    # Weather queries (placeholder - would need weather API)
    if any(word in message_lower for word in ["weather", "temperature", "rain", "sunny", "cloudy", "forecast"]):
        weather_responses = [
            "I can't check the live weather right now, but I can tell you it's always sunny in my world!",
            "I don't have access to real-time weather data, but I hope you're having a great day!",
            "Weather updates aren't available right now, but I'm here to brighten your day!",
            "I can't check the weather, but I can tell you that every day is a good day when you're talking to me!"
        ]
        return random.choice(weather_responses)

    # Thank you responses
    if any(word in message_lower for word in ["thank you", "thanks", "appreciate", "grateful"]):
        thanks_messages = [
            "You're very welcome! I'm happy to help.",
            "My pleasure! That's what I'm here for.",
            "You're welcome! Feel free to ask if you need anything else.",
            "No problem at all! I'm glad I could help.",
            "You're welcome! I'm always here to assist you."
        ]
        return random.choice(thanks_messages)

    # Compliment responses
    if any(word in message_lower for word in ["smart", "intelligent", "amazing", "awesome", "great", "wonderful", "excellent"]):
        compliment_responses = [
            "Thank you! I appreciate the kind words. I'm here to help you succeed!",
            "That's very kind of you to say! I'm always learning and improving.",
            "Thank you! I do my best to be helpful and accurate.",
            "I appreciate that! I'm designed to be as helpful as possible.",
            "Thank you! I'm here to make your life easier and more productive."
        ]
        return random.choice(compliment_responses)

    # Fun facts
    if any(word in message_lower for word in ["bored", "entertain me", "something interesting", "fun fact", "tell me something"]):
        fun_facts = [
            "Did you know that honey never spoils? Archaeologists have found pots of honey in ancient Egyptian tombs that are over 3000 years old and still perfectly edible!",
            "Here's a fun fact: A group of flamingos is called a 'flamboyance'!",
            "Interesting fact: The human brain contains approximately 86 billion neurons!",
            "Fun fact: There are more possible games of chess than there are atoms in the observable universe!",
            "Did you know that a jiffy is an actual unit of time? It's 1/100th of a second!",
            "Fun fact: Octopuses have three hearts and blue blood!",
            "Did you know that a group of owls is called a 'parliament'?",
            "Interesting: Bananas are berries, but strawberries aren't!"
        ]
        return random.choice(fun_facts)

    # Wikipedia search queries
    if any(word in message_lower for word in ["what is", "who is", "tell me about", "search for", "wikipedia"]):
        try:
            # Extract search term by removing common query words
            search_terms = ["what is", "who is", "tell me about", "search for", "wikipedia"]
            search_query = message_lower
            for term in search_terms:
                search_query = search_query.replace(term, "").strip()
            
            if search_query:
                # Set language to English
                wikipedia.set_lang("en")
                # Get summary
                summary = wikipedia.summary(search_query, sentences=2)
                return f"Here's what I found about {search_query}: {summary}"
        except wikipedia.exceptions.DisambiguationError as e:
            return f"I found multiple results for '{search_query}'. Could you be more specific? Options: {', '.join(e.options[:5])}"
        except wikipedia.exceptions.PageError:
            return f"Sorry, I couldn't find information about '{search_query}' on Wikipedia."
        except Exception:
            return f"I had trouble searching for '{search_query}'. Please try a different search term."
    
    # Greeting responses
    if any(word in message_lower for word in ["hello", "hi", "hey", "good morning", "good afternoon", "good evening"]):
        greetings = [
            "Hello! How can I assist you today?",
            "Hi there! What can I help you with?",
            "Good to see you! How are you doing?",
            "Hello! I'm here to help with whatever you need.",
            "Hi! What's on your mind today?"
        ]
        import random
        return random.choice(greetings)
    
    # Help requests
    if any(word in message_lower for word in ["help", "what can you do", "capabilities", "assist"]):
        return """I'm JARVIS, your AI assistant! I can help you with:
• Answering questions and having conversations
• Telling jokes and providing entertainment
• Checking the current time and date
• Summarizing information and documents
• Voice conversations (speak and listen)
• Managing your daily tasks and notes
• Integrating with your email, calendar, and productivity tools

Just ask me anything or start a conversation!"""
    
    # Goodbye responses
    if any(word in message_lower for word in ["bye", "goodbye", "see you", "farewell", "exit"]):
        return "Goodbye! It was great talking with you. Feel free to come back anytime you need assistance!"
    
    # How are you / status queries
    if any(word in message_lower for word in ["how are you", "how do you feel", "status", "doing"]):
        return "I'm doing great, thank you for asking! I'm here and ready to help you with whatever you need. How are you doing today?"
    
    return None  # No general query matched

async def get_llm_response(message: str, use_gemini: bool = False) -> str:
    """Get response from LLM for complex queries"""
    prompt = f"""You are JARVIS, a helpful AI assistant. Respond to the user's message in a conversational, friendly manner. 
Keep responses concise but informative. If the user asks about something you don't know, be honest about it.

User message: {message}

Response:"""

    try:
        # Prefer Gemini if requested and configured
        try:
            import google.generativeai as genai  # type: ignore
        except Exception:
            genai = None  # type: ignore
        if use_gemini and settings.gemini_api_key and genai is not None:
            try:
                genai.configure(api_key=settings.gemini_api_key)
                model = genai.GenerativeModel("gemini-1.5-flash")
                resp = model.generate_content(prompt)
                text = getattr(resp, "text", None)
                if callable(text):
                    text = resp.text()
                if not text and getattr(resp, "candidates", None):
                    text = resp.candidates[0].content.parts[0].text
                if text:
                    return text
            except Exception:
                pass
        if settings.OLLAMA_BASE_URL:
            async with httpx.AsyncClient(base_url=settings.OLLAMA_BASE_URL, timeout=120) as client:
                resp = await client.post("/api/generate", json={
                    "model": "llama3:8b", 
                    "prompt": prompt, 
                    "stream": False
                })
                resp.raise_for_status()
                data = resp.json()
                return data.get("response", "I'm sorry, I couldn't process that request.")
        else:
            return "I'm sorry, my AI capabilities are currently unavailable. Please try again later."
    except httpx.TimeoutException:
        return "I'm taking a bit longer to think about that. Let me give you a quick response: I'm here to help! What would you like to know?"
    except Exception as e:
        return f"I'm sorry, I encountered an error: {str(e)}"

async def generate_speech(text: str) -> str | None:
    """Generate speech audio from text using Google TTS if enabled, fallback to espeak/pyttsx3"""
    if not text.strip():
        return None

    try:
        # Create temporary file for audio output
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav", dir="/tmp") as tmp_file:
            output_path = tmp_file.name

        # Use ElevenLabs TTS only
        if ElevenLabs is not None and settings.elevenlabs_api_key:
            client = ElevenLabs(api_key=settings.elevenlabs_api_key)
            audio = client.generate(
                text=text,
                voice=settings.elevenlabs_voice_id,
                model=settings.elevenlabs_model,
                voice_settings={
                    "stability": settings.elevenlabs_stability,
                    "similarity_boost": settings.elevenlabs_similarity_boost
                }
            )
            
            # Save audio to file
            with open(output_path, "wb") as f:
                for chunk in audio:
                    f.write(chunk)
            
            if os.path.exists(output_path) and os.path.getsize(output_path) > 0:
                return f"/tmp/{os.path.basename(output_path)}"
        
        # No fallback - ElevenLabs only
        return None

    except Exception as e:
        print(f"TTS error: {e}")
        return None

@router.post("/message")
async def chat_message(request: ChatMessage):
    user_message = request.message.strip()
    if not user_message:
        raise HTTPException(status_code=400, detail="No message provided")

    # Check for general knowledge queries first (fast Python library responses)
    response_text = await handle_general_queries(user_message)
    
    if not response_text:
        # Only use LLM for very specific complex queries that can't be handled by Python libraries
        # Check if it's a complex query that needs LLM
        complex_keywords = ["explain", "analyze", "compare", "describe", "discuss", "opinion", "think", "believe", "creative", "write", "story", "poem", "essay"]
        if any(word in user_message.lower() for word in complex_keywords) or len(user_message.split()) > 10:
            response_text = await get_llm_response(user_message, use_gemini=request.useGemini)
        else:
            # For simple queries that don't match our patterns, give a helpful response
            response_text = "I'm not sure how to help with that specific question. Try asking me about time, jokes, math, or search for information. You can also say 'help' to see what I can do!"

    # Generate audio if speech is enabled
    audio_url = None
    if request.speechEnabled:
        audio_url = await generate_speech(response_text)

    return ChatResponse(response=response_text, audioUrl=audio_url)
