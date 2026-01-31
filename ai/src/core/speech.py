"""
Speech Recognition and Text-to-Speech Module
Handles voice input/output with multi-language support
"""

import os
import tempfile
import uuid
import time
import speech_recognition as sr
from gtts import gTTS
import playsound
from typing import Optional


class SpeechManager:
    """Manages speech recognition and text-to-speech functionality"""
    
    def __init__(self):
        """Initialize speech manager"""
        # Initialize speech recognizer
        self.recognizer = sr.Recognizer()
        self.recognizer.energy_threshold = 300
        self.recognizer.dynamic_energy_threshold = True
        self.recognizer.pause_threshold = 0.8
        self.recognizer.operation_timeout = 5
    
    def speak(self, text: str, lang_code: str = 'hi-IN') -> None:
        """
        Convert text to speech and play it
        
        Args:
            text: Text to speak
            lang_code: Language code (hi-IN, mr-IN, en-IN)
        """
        try:
            if not text:
                return
            
            # Extract language prefix for gTTS (hi, mr, en)
            lang = lang_code[:2]
            
            # Generate speech
            tts = gTTS(text=str(text), lang=lang)
            
            # Save to temporary file
            temp_file = os.path.join(
                tempfile.gettempdir(), 
                f"{uuid.uuid4()}.mp3"
            )
            tts.save(temp_file)
            
            # Play audio
            playsound.playsound(temp_file)
            
            # Clean up
            try:
                os.remove(temp_file)
            except Exception:
                pass
                
        except Exception as e:
            # Fallback to console output
            print(f"TTS Error: {e}")
            print(f"Agent: {text}")
    
    def listen(
        self, 
        lang_code: str = 'hi-IN', 
        prompt_text: Optional[str] = None,
        timeout: int = 6,
        phrase_time_limit: int = 6
    ) -> str:
        """
        Listen to microphone and convert speech to text
        
        Args:
            lang_code: Language code for recognition
            prompt_text: Optional text to speak before listening
            timeout: Seconds to wait for speech
            phrase_time_limit: Maximum phrase duration
            
        Returns:
            Recognized text (lowercase) or empty string on failure
        """
        # Speak prompt if provided
        if prompt_text:
            self.speak(prompt_text, lang_code)
        
        try:
            with sr.Microphone() as source:
                print("🎤 Listening...")
                
                # Adjust for ambient noise
                self.recognizer.adjust_for_ambient_noise(source, duration=0.6)
                
                # Listen for audio
                audio = self.recognizer.listen(
                    source, 
                    timeout=timeout, 
                    phrase_time_limit=phrase_time_limit
                )
                
                # Recognize speech
                text = self.recognizer.recognize_google(audio, language=lang_code)
                print(f"👤 {text}")
                
                return text.lower().strip()
                
        except sr.WaitTimeoutError:
            self.speak("I didn't hear anything.", lang_code)
            return ""
            
        except sr.UnknownValueError:
            # Language-specific retry messages
            fallback_messages = {
                'hi-IN': "मैं समझ नहीं पाया, कृपया दोहराएँ।",
                'mr-IN': "मला समजले नाही, कृपया पुन्हा बोला.",
                'en-IN': "I did not understand, please repeat."
            }
            self.speak(
                fallback_messages.get(lang_code, fallback_messages['en-IN']), 
                lang_code
            )
            return ""
            
        except Exception as e:
            print(f"Listen error: {e}")
            self.speak("There was an error with listening.", lang_code)
            return ""
    
    def cleanup(self):
        """Clean up resources"""
        try:
            pass
        except Exception:
            pass

