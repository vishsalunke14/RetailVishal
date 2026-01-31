from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import base64
import json
import speech_recognition as sr
from io import BytesIO
import audioop
import os
import shutil
import sys
from pathlib import Path
from datetime import datetime

# Configure FFmpeg paths for pydub BEFORE importing AudioSegment
# This prevents the "Couldn't find ffmpeg" warning
def configure_ffmpeg_paths():
    """Find and configure FFmpeg/ffprobe paths for pydub"""
    ffmpeg_path = None
    ffprobe_path = None
    
    # Refresh PATH environment variable
    if sys.platform == 'win32':
        # Merge PATH from both system and user environment
        path_env = os.environ.get('PATH', '')
        path_env2 = os.environ.get('Path', '')
        if path_env2 and path_env2 not in path_env:
            os.environ['PATH'] = path_env + os.pathsep + path_env2
    
    # Check PATH first
    ffmpeg_exe = shutil.which('ffmpeg')
    ffprobe_exe = shutil.which('ffprobe')
    
    if ffmpeg_exe:
        ffmpeg_path = ffmpeg_exe
    if ffprobe_exe:
        ffprobe_path = ffprobe_exe
    
    # If not in PATH, try common Windows installation locations
    if not ffmpeg_path or not ffprobe_path:
        # Try WinGet installation path (dynamic)
        user_profile = os.environ.get('USERPROFILE', os.environ.get('HOME', ''))
        winget_base = os.path.join(user_profile, 'AppData', 'Local', 'Microsoft', 'WinGet', 'Packages')
        
        common_paths = []
        
        # Search for FFmpeg in WinGet packages directory
        if os.path.exists(winget_base):
            try:
                for package_dir in os.listdir(winget_base):
                    if 'ffmpeg' in package_dir.lower():
                        package_path = os.path.join(winget_base, package_dir)
                        # Look for bin directory in subdirectories
                        for root, dirs, files in os.walk(package_path):
                            if 'bin' in dirs:
                                bin_path = os.path.join(root, 'bin')
                                common_paths.insert(0, bin_path)  # Add to front for priority
                                break
            except Exception:
                pass  # Ignore permission errors
        
        # Add other common paths
        common_paths.extend([
            r"C:\ffmpeg\bin",
            r"C:\Program Files\ffmpeg\bin",
            r"C:\Program Files (x86)\ffmpeg\bin",
        ])
        
        for path in common_paths:
            if os.path.exists(path):
                ffmpeg_candidate = os.path.join(path, 'ffmpeg.exe')
                ffprobe_candidate = os.path.join(path, 'ffprobe.exe')
                if os.path.exists(ffmpeg_candidate) and not ffmpeg_path:
                    ffmpeg_path = ffmpeg_candidate
                if os.path.exists(ffprobe_candidate) and not ffprobe_path:
                    ffprobe_path = ffprobe_candidate
                if ffmpeg_path and ffprobe_path:
                    break
    
    # Set environment variables for pydub
    if ffmpeg_path:
        os.environ['FFMPEG_BINARY'] = ffmpeg_path
        os.environ['FFPROBE_BINARY'] = ffprobe_path
        # Also add FFmpeg bin directory to PATH for subprocess calls
        ffmpeg_dir = os.path.dirname(ffmpeg_path)
        current_path = os.environ.get('PATH', '')
        if ffmpeg_dir not in current_path:
            os.environ['PATH'] = ffmpeg_dir + os.pathsep + current_path
        print(f"✅ Configured FFmpeg at: {ffmpeg_path}")
    if ffprobe_path:
        print(f"✅ Configured ffprobe at: {ffprobe_path}")
    
    return ffmpeg_path, ffprobe_path

# Configure FFmpeg paths before importing pydub
configure_ffmpeg_paths()

# Import voice-driven functions from the retail model files
from Retail_bill import (
    run_billing_session,
    validate_and_extract_number,
    get_db_connection,
    get_current_user_id
)
from Retail_inventory import (
    enter_item_data_once
)
from api_bills import get_all_bills, get_bill_by_invoice

app = FastAPI()

# Allow mobile frontend to connect (tighten origins in production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class LangRequest(BaseModel):
    lang: str = "en-IN"


@app.get("/")
def root():
    return {"message": "Voice Billing API is running!"}


@app.post("/run_billing/")
def billing(req: LangRequest):
    try:
        run_billing_session(req.lang)
        return {"status": "success", "message": "Billing session completed successfully!"}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.post("/add_item/")
def add_item(req: LangRequest):
    try:
        enter_item_data_once(req.lang)
        return {"status": "success", "message": "Item added successfully!"}
    except Exception as e:
        return {"status": "error", "message": str(e)}


# Initialize speech recognizer with optimized settings for faster processing
recognizer = sr.Recognizer()
recognizer.energy_threshold = 300  # Lower threshold for faster detection
recognizer.dynamic_energy_threshold = True  # Auto-adjust
recognizer.pause_threshold = 0.8  # Shorter pause detection (default is 0.8, can go lower)
recognizer.operation_timeout = 5  # Timeout after 5 seconds (faster failure)


def recognize_audio_from_base64(audio_base64: str, lang_code: str = 'en-IN') -> str:
    """
    Convert base64 audio to text using speech recognition.
    Handles various audio formats from mobile devices (M4A, AAC, WAV, etc.).
    Returns recognized text or empty string on failure.
    """
    try:
        import wave
        import tempfile
        import os
        import shutil
        from pydub import AudioSegment
        
        # Configure pydub to use FFmpeg/ffprobe (set paths explicitly)
        ffmpeg_path = os.environ.get('FFMPEG_BINARY')
        ffprobe_path = os.environ.get('FFPROBE_BINARY')
        
        if ffmpeg_path:
            AudioSegment.converter = ffmpeg_path
        if ffprobe_path:
            AudioSegment.ffprobe = ffprobe_path
        
        # Decode base64 audio
        audio_data = base64.b64decode(audio_base64)
        
        # Determine audio format based on file header
        audio_format = None
        if len(audio_data) >= 4:
            if audio_data[:4] == b'RIFF' or audio_data[:4] == b'riff':
                audio_format = 'wav'
            elif audio_data[:4] == b'ftyp' or (len(audio_data) > 8 and audio_data[4:8] == b'ftyp'):
                audio_format = 'm4a'  # M4A/AAC format
            elif len(audio_data) >= 3 and audio_data[:3] == b'ID3':
                audio_format = 'mp3'  # MP3 format (ID3 tag)
            elif len(audio_data) >= 2 and audio_data[:2] == b'\xff\xfb':
                audio_format = 'mp3'  # MP3 format (MPEG header)
            elif audio_data[:4] == b'fLaC':
                audio_format = 'flac'  # FLAC format
            elif len(audio_data) >= 12 and audio_data[4:12] == b'ftypmp4':
                audio_format = 'm4a'  # M4A variant (MP4 container)
        
        print(f"🔍 Detected audio format: {audio_format or 'unknown'}")
        
        # Create temporary file with appropriate extension
        if audio_format == 'wav':
            temp_ext = '.wav'
        elif audio_format == 'm4a':
            temp_ext = '.m4a'
        elif audio_format == 'mp3':
            temp_ext = '.mp3'
        elif audio_format == 'flac':
            temp_ext = '.flac'
        else:
            # Try WAV first, then M4A as fallback
            temp_ext = '.wav'
        
        temp_input = None
        temp_output = None
        
        try:
            # Write audio data to temporary file
            with tempfile.NamedTemporaryFile(delete=False, suffix=temp_ext) as tmp_input:
                tmp_input.write(audio_data)
                temp_input = tmp_input.name
            
            # Convert to WAV if needed (pydub can handle various formats)
            if audio_format != 'wav':
                print(f"🔄 Converting {audio_format} to WAV format...")
                try:
                    # Load audio file using pydub (supports M4A, MP3, AAC, etc.)
                    audio = AudioSegment.from_file(temp_input)
                    
                    # Optimize for speech recognition: 16kHz mono 16-bit (smallest file, fastest processing)
                    # No need to normalize or enhance - just convert format
                    audio = audio.set_frame_rate(16000).set_channels(1).set_sample_width(2)
                    
                    # Save as WAV (no compression = faster processing)
                    temp_output = tempfile.NamedTemporaryFile(delete=False, suffix='.wav').name
                    audio.export(temp_output, format="wav", parameters=["-ar", "16000", "-ac", "1"])
                    
                    # Use the converted WAV file
                    wav_file_path = temp_output
                    print(f"✅ Successfully converted {audio_format} to WAV (16kHz mono)")
                except Exception as convert_error:
                    error_msg = str(convert_error).lower()
                    if 'ffmpeg' in error_msg or 'no such file' in error_msg:
                        print(f"⚠️ Format conversion failed: FFmpeg not found. Please install FFmpeg.")
                        print(f"   Error details: {convert_error}")
                    else:
                        print(f"⚠️ Format conversion failed: {convert_error}")
                    # Fallback: try original file as WAV (won't work but we'll try)
                    wav_file_path = temp_input
            else:
                # Already WAV - check if we need to optimize it
                wav_file_path = temp_input
                # Try to optimize existing WAV if needed (can skip if already optimal)
                try:
                    with wave.open(wav_file_path, 'rb') as wav_check:
                        rate = wav_check.getframerate()
                        channels = wav_check.getnchannels()
                        # If not optimal format, convert
                        if rate != 16000 or channels != 1:
                            print(f"🔄 Optimizing WAV: {rate}Hz {channels}ch → 16kHz mono")
                            audio = AudioSegment.from_wav(wav_file_path)
                            audio = audio.set_frame_rate(16000).set_channels(1).set_sample_width(2)
                            temp_output = tempfile.NamedTemporaryFile(delete=False, suffix='.wav').name
                            audio.export(temp_output, format="wav", parameters=["-ar", "16000", "-ac", "1"])
                            wav_file_path = temp_output
                except:
                    pass  # If optimization fails, use original
            
            # Read WAV file and extract audio data
            try:
                with wave.open(wav_file_path, 'rb') as wav_file:
                    frames = wav_file.getnframes()
                    sample_rate = wav_file.getframerate()
                    sample_width = wav_file.getsampwidth()
                    audio_bytes = wav_file.readframes(frames)
                    
                    # Create AudioData object for speech recognition
                    audio_source = sr.AudioData(audio_bytes, sample_rate=sample_rate, sample_width=sample_width)
                    
                    # Recognize speech
                    text = recognizer.recognize_google(audio_source, language=lang_code)
                    print(f"🎤 Recognized: {text}")
                    
                    return text.lower().strip()
            except Exception as wav_error:
                print(f"⚠️ WAV processing failed: {wav_error}")
                # Fallback: try direct AudioData with common sample rates
                for sample_rate in [44100, 16000, 8000]:
                    try:
                        # Try to use raw audio data (might work if it's already PCM)
                        audio_source = sr.AudioData(audio_data, sample_rate=sample_rate, sample_width=2)
                        text = recognizer.recognize_google(audio_source, language=lang_code)
                        print(f"🎤 Recognized (fallback {sample_rate}Hz): {text}")
                        return text.lower().strip()
                    except Exception as fallback_error:
                        print(f"⚠️ Fallback {sample_rate}Hz failed: {fallback_error}")
                        continue
                
                print("❌ Could not process audio with any format")
                return ""
                
        finally:
            # Clean up temporary files
            try:
                if temp_input and os.path.exists(temp_input):
                    os.unlink(temp_input)
                if temp_output and os.path.exists(temp_output):
                    os.unlink(temp_output)
            except Exception as cleanup_error:
                print(f"⚠️ Cleanup error: {cleanup_error}")
            
    except sr.UnknownValueError:
        print("❌ Could not understand audio")
        return ""
    except sr.RequestError as e:
        print(f"❌ Speech recognition API error: {e}")
        return ""
    except Exception as e:
        print(f"❌ Audio processing error: {e}")
        import traceback
        traceback.print_exc()
        return ""


async def handle_add_item_websocket(websocket: WebSocket, lang_code: str = 'en-IN', user_id: int = None):
    """
    Handle the add item conversation flow via WebSocket.
    """
    conn = get_db_connection()
    cur = conn.cursor()
    
    if not user_id:
        user_id = get_current_user_id()
    
    msgs = {
        'ask_name': {
            'hi-IN': "कृपया आइटम का नाम बोलें।", 
            'mr-IN': "कृपया आयटमचे नाव बोला।", 
            'en-IN': "Please say the item name."
        },
        'ask_purchase': {
            'hi-IN': "कृपया खरीद मूल्य बोलें।", 
            'mr-IN': "कृपया खरेदी किंमत बोला।", 
            'en-IN': "Please say the purchase price."
        },
        'ask_sale': {
            'hi-IN': "कृपया बिक्री मूल्य बोलें।", 
            'mr-IN': "कृपया विक्री किंमत बोला।", 
            'en-IN': "Please say the sale price."
        },
        'ask_stock': {
            'hi-IN': "कृपया स्टॉक की मात्रा बोलें।", 
            'mr-IN': "कृपया स्टॉकची संख्या बोला।", 
            'en-IN': "Please say the stock quantity."
        },
        'success': {
            'hi-IN': "डेटा सफलतापूर्वक जोड़ा गया।", 
            'mr-IN': "डेटा यशस्वीरीत्या जोडला गेला।", 
            'en-IN': "Data inserted successfully."
        },
        'error': {
            'hi-IN': "त्रुटि हुई, कृपया पुनः प्रयास करें।",
            'mr-IN': "त्रुटी आली, कृपया पुन्हा प्रयत्न करा।",
            'en-IN': "An error occurred, please try again."
        }
    }
    
    try:
        # Step 1: Ask for item name
        await websocket.send_json({
            "type": "speak",
            "text": msgs['ask_name'][lang_code],
            "step": "name"
        })
        
        name = None
        while True:
            data = await websocket.receive_json()
            if data.get("type") == "audio":
                audio_base64 = data.get("audio", "")
                recognized_text = recognize_audio_from_base64(audio_base64, lang_code)
                if recognized_text:
                    name = recognized_text
                    await websocket.send_json({
                        "type": "acknowledge",
                        "recognized": recognized_text,
                        "step": "name"
                    })
                    break
                else:
                    await websocket.send_json({
                        "type": "error",
                        "text": msgs['ask_name'][lang_code],
                        "step": "name_retry"
                    })
            elif data.get("type") == "cancel":
                return
        
        # Step 2: Ask for purchase price
        await websocket.send_json({
            "type": "speak",
            "text": msgs['ask_purchase'][lang_code],
            "step": "purchase"
        })
        
        purchase = None
        while True:
            data = await websocket.receive_json()
            if data.get("type") == "audio":
                audio_base64 = data.get("audio", "")
                recognized_text = recognize_audio_from_base64(audio_base64, lang_code)
                if recognized_text:
                    purchase = validate_and_extract_number(recognized_text, "purchase price", lang_code)
                    if purchase is not None:
                        await websocket.send_json({
                            "type": "acknowledge",
                            "recognized": recognized_text,
                            "step": "purchase"
                        })
                        break
                    else:
                        await websocket.send_json({
                            "type": "error",
                            "text": msgs['ask_purchase'][lang_code],
                            "step": "purchase_retry"
                        })
            elif data.get("type") == "cancel":
                return
        
        # Step 3: Ask for sale price
        await websocket.send_json({
            "type": "speak",
            "text": msgs['ask_sale'][lang_code],
            "step": "sale"
        })
        
        sale_price = None
        while True:
            data = await websocket.receive_json()
            if data.get("type") == "audio":
                audio_base64 = data.get("audio", "")
                recognized_text = recognize_audio_from_base64(audio_base64, lang_code)
                if recognized_text:
                    sale_price = validate_and_extract_number(recognized_text, "sale price", lang_code)
                    if sale_price is not None:
                        await websocket.send_json({
                            "type": "acknowledge",
                            "recognized": recognized_text,
                            "step": "sale"
                        })
                        break
                    else:
                        await websocket.send_json({
                            "type": "error",
                            "text": msgs['ask_sale'][lang_code],
                            "step": "sale_retry"
                        })
            elif data.get("type") == "cancel":
                return
        
        # Step 4: Ask for stock quantity
        await websocket.send_json({
            "type": "speak",
            "text": msgs['ask_stock'][lang_code],
            "step": "stock"
        })
        
        quantity = None
        while True:
            data = await websocket.receive_json()
            if data.get("type") == "audio":
                audio_base64 = data.get("audio", "")
                recognized_text = recognize_audio_from_base64(audio_base64, lang_code)
                if recognized_text:
                    quantity = validate_and_extract_number(recognized_text, "stock quantity", lang_code)
                    if quantity is not None:
                        quantity = int(quantity)
                        await websocket.send_json({
                            "type": "acknowledge",
                            "recognized": recognized_text,
                            "step": "stock"
                        })
                        break
                    else:
                        await websocket.send_json({
                            "type": "error",
                            "text": msgs['ask_stock'][lang_code],
                            "step": "stock_retry"
                        })
            elif data.get("type") == "cancel":
                return
        
        # Step 5: Insert into database
        try:
            cur.execute("""
                INSERT INTO items (
                    user_id, name, purchase_price, sale_price, quantity,
                    created_date, last_updated, final_price
                ) VALUES (%s, %s, %s, %s, %s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, %s)
                RETURNING id
            """, (user_id, name, purchase, sale_price, quantity, sale_price))
            
            item_id = cur.fetchone()[0]
            
            # Also insert into inventory table
            cur.execute("""
                INSERT INTO inventory (
                    item_id, current_stock, user_id, created_date, last_updated
                ) VALUES (%s, %s, %s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            """, (item_id, quantity, user_id))
            
            conn.commit()
            
            # Send success message
            await websocket.send_json({
                "type": "speak",
                "text": msgs['success'][lang_code],
                "step": "complete",
                "status": "success"
            })
            
            print("✅ Item added successfully!")
            
        except Exception as e:
            conn.rollback()
            print("❌ Insert error:", e)
            await websocket.send_json({
                "type": "speak",
                "text": msgs['error'][lang_code],
                "step": "error",
                "status": "error",
                "error_message": str(e)
            })
    
    except WebSocketDisconnect:
        print("Client disconnected")
    except Exception as e:
        print(f"WebSocket error: {e}")
        await websocket.send_json({
            "type": "error",
            "text": msgs['error'][lang_code],
            "error_message": str(e)
        })
    finally:
        cur.close()
        conn.close()


@app.websocket("/ws/add_item/{lang_code}")
async def websocket_add_item(websocket: WebSocket, lang_code: str = "en-IN"):
    """
    WebSocket endpoint for voice-driven add item flow.
    Client sends base64-encoded audio, server responds with text to speak.
    """
    client_ip = websocket.client.host if websocket.client else "unknown"
    print(f"🔌 WebSocket connection from {client_ip}")
    await websocket.accept()
    print(f"✅ WebSocket accepted for {lang_code}")
    
    try:
        print("⏳ Waiting for initial message...")
        # Wait for initial connection message with user_id if provided
        initial_msg = await websocket.receive_json()
        print(f"📨 Received initial message: {initial_msg}")
        user_id = initial_msg.get("user_id")
        print(f"👤 User ID: {user_id}")
        
        # Start the conversation flow
        await handle_add_item_websocket(websocket, lang_code, user_id)
        
    except WebSocketDisconnect:
        print(f"❌ Client disconnected from add_item (normal disconnect)")
    except json.JSONDecodeError as e:
        print(f"❌ JSON decode error: {e}")
        try:
            await websocket.send_json({
                "type": "error",
                "text": "Invalid JSON format",
                "step": "error"
            })
        except:
            pass
    except Exception as e:
        print(f"❌ WebSocket connection error: {e}")
        import traceback
        traceback.print_exc()
        try:
            await websocket.send_json({
                "type": "error",
                "text": f"Server error: {str(e)}",
                "step": "error"
            })
            await websocket.close()
        except:
            pass


async def handle_billing_websocket(websocket: WebSocket, lang_code: str = 'en-IN', user_id: int = None):
    """
    Handle the billing conversation flow via WebSocket.
    Uses run_billing_session logic but adapted for WebSocket.
    """
    from Retail_bill import (
        load_inventory_to_dict,
        parse_item_command,
        save_invoice_to_db
    )
    
    if not user_id:
        user_id = get_current_user_id()
    
    msgs = {
        'start': {
            'hi-IN': "बिलिंग सत्र शुरू हुआ। एक-एक करके आइटम बोलें। जब पूरा हो जाए तो 'समाप्त' कहें।",
            'mr-IN': "बिलिंग सत्र सुरू झाले. एक-एक करून आयटम बोला. जेव्हा पूर्ण झाले तेव्हा 'समाप्त' म्हणा.",
            'en-IN': "Billing session started. Say items one by one. Say 'finish' when done."
        },
        'add_item': {
            'hi-IN': "कृपया उत्पादन और मात्रा बोलें (या समाप्त कहें)।",
            'mr-IN': "कृपया उत्पादन आणि प्रमाण बोला (किंवा समाप्त म्हणा).",
            'en-IN': "Please say product and quantity (or say finish)."
        },
        'item_not_found': {
            'hi-IN': "आइटम {0} इन्वेंटरी में नहीं मिला।",
            'mr-IN': "आयटम {0} इन्वेंटरीमध्ये सापडले नाही.",
            'en-IN': "Item {0} not found in inventory."
        },
        'insufficient_stock': {
            'hi-IN': "केवल {0} इकाइयाँ {1} उपलब्ध हैं।",
            'mr-IN': "केवळ {0} युनिट्स {1} उपलब्ध आहेत.",
            'en-IN': "Only {0} units of {1} available."
        },
        'added': {
            'hi-IN': "{0} की {1} मात्रा {2} प्रत्येक पर जोड़ी गई। उप-योग {3}।",
            'mr-IN': "{1} प्रमाण {0} {2} प्रत्येकी जोडले. उप-योग {3}.",
            'en-IN': "Added {1} of {0} at {2} each. Subtotal {3}."
        },
        'no_items': {
            'hi-IN': "कोई आइटम नहीं जोड़ा गया। बिलिंग रद्द कर रहे हैं।",
            'mr-IN': "कोणतेही आयटम जोडले नाहीत. बिलिंग रद्द करत आहे.",
            'en-IN': "No items added. Canceling billing."
        },
        'success': {
            'hi-IN': "बिलिंग पूर्ण हुआ। कुल राशि {0} है।",
            'mr-IN': "बिलिंग पूर्ण झाले. एकूण रक्कम {0} आहे.",
            'en-IN': "Billing completed. Total amount is {0}."
        },
        'error': {
            'hi-IN': "बिल सहेजने में त्रुटि हुई।",
            'mr-IN': "बिल सेव्ह करताना त्रुटी आली.",
            'en-IN': "Error saving bill."
        }
    }
    
    try:
        # Load inventory - pass user_id to the function
        inventory = load_inventory_to_dict(user_id)
        if not inventory:
            await websocket.send_json({
                "type": "speak",
                "text": "Inventory is empty. Please add items first.",
                "status": "error"
            })
            return
        
        # Start billing session
        await websocket.send_json({
            "type": "speak",
            "text": msgs['start'][lang_code],
            "step": "start"
        })
        
        cart = []
        
        while True:
            # Wait for audio input
            data = await websocket.receive_json()
            
            if data.get("type") == "cancel":
                return
            
            if data.get("type") == "audio":
                audio_base64 = data.get("audio", "")
                recognized_text = recognize_audio_from_base64(audio_base64, lang_code)
                
                if not recognized_text:
                    await websocket.send_json({
                        "type": "error",
                        "text": msgs['add_item'][lang_code],
                        "step": "retry"
                    })
                    continue
                
                # Check if user wants to finish
                finish_keywords = ["finish", "done", "complete", "समाप्त", "नहीं", "थांब"]
                if any(w in recognized_text for w in finish_keywords):
                    break
                
                # Parse item command
                product_text, qty = parse_item_command(recognized_text)
                product_key = product_text.lower().strip()
                
                print(f"🔍 Parsed command: product='{product_text}', qty={qty}, product_key='{product_key}'")
                print(f"📦 Available inventory keys: {list(inventory.keys())}")
                
                # Try direct or fuzzy match
                selected = None
                
                # Method 1: Exact match (case-insensitive)
                if product_key in inventory:
                    selected = inventory[product_key]
                    print(f"✅ Exact match found: {selected['name']}")
                else:
                    # Method 2: Partial match - check if product_key is contained in any inventory name
                    for name, info in inventory.items():
                        # Check if product_key is in name or name is in product_key
                        if product_key in name or name in product_key:
                            selected = info
                            print(f"✅ Partial match found: '{name}' matches '{product_key}' -> {selected['name']}")
                            break
                    
                    # Method 3: Word-based matching - check first word
                    if not selected:
                        product_first_word = product_key.split()[0] if product_key.split() else ""
                        for name, info in inventory.items():
                            name_first_word = name.split()[0] if name.split() else ""
                            if product_first_word and name_first_word and (
                                product_first_word in name_first_word or 
                                name_first_word in product_first_word
                            ):
                                selected = info
                                print(f"✅ Word match found: '{name}' (first word: '{name_first_word}') matches '{product_key}' (first word: '{product_first_word}') -> {selected['name']}")
                                break
                
                if not selected:
                    print(f"❌ No match found for '{product_key}' in inventory")
                    await websocket.send_json({
                        "type": "speak",
                        "text": msgs['item_not_found'][lang_code].format(product_text),
                        "step": "item_not_found"
                    })
                    continue
                
                # Check stock availability
                print(f"📊 Item found: {selected['name']}, Stock: {selected['current_stock']}, Requested: {qty}")
                if selected['current_stock'] <= 0:
                    await websocket.send_json({
                        "type": "speak",
                        "text": f"Item {selected['name']} has no stock available (0 units). Please add stock to inventory first.",
                        "step": "no_stock"
                    })
                    print(f"⚠️ Item '{selected['name']}' has 0 stock")
                    continue
                elif selected['current_stock'] < qty:
                    await websocket.send_json({
                        "type": "speak",
                        "text": msgs['insufficient_stock'][lang_code].format(
                            selected['current_stock'], selected['name']
                        ),
                        "step": "insufficient_stock"
                    })
                    print(f"⚠️ Insufficient stock: requested {qty}, available {selected['current_stock']}")
                    continue
                
                unit_price = selected['sale_price']
                amount = unit_price * float(qty)
                cart.append({
                    "item_id": selected['id'],
                    "name": selected['name'],
                    "qty": qty,
                    "unit_price": unit_price,
                    "amount": amount
                })
                
                await websocket.send_json({
                    "type": "speak",
                    "text": msgs['added'][lang_code].format(
                        selected['name'], qty, unit_price, amount
                    ),
                    "step": "item_added",
                    "cart_item": {
                        "name": selected['name'],
                        "qty": qty,
                        "unit_price": unit_price,
                        "amount": amount
                    }
                })
        
        # Finalize and save invoice
        if not cart:
            await websocket.send_json({
                "type": "speak",
                "text": msgs['no_items'][lang_code],
                "status": "cancelled"
            })
            return
        
        total = sum(x['amount'] for x in cart)
        
        # Save to invoices table - pass user_id to the function
        invoice_no = save_invoice_to_db(cart, total, lang_code, user_id)
        
        if invoice_no:
            await websocket.send_json({
                "type": "speak",
                "text": msgs['success'][lang_code].format(total),
                "step": "complete",
                "status": "success",
                "invoice_number": invoice_no,
                "total_amount": total,
                "cart": cart
            })
        else:
            await websocket.send_json({
                "type": "speak",
                "text": msgs['error'][lang_code],
                "status": "error"
            })
            
    except WebSocketDisconnect:
        print("Client disconnected from billing")
    except Exception as e:
        print(f"Billing WebSocket error: {e}")
        import traceback
        traceback.print_exc()
        await websocket.send_json({
            "type": "error",
            "text": msgs['error'][lang_code],
            "error_message": str(e)
        })


@app.websocket("/ws/billing/{lang_code}")
async def websocket_billing(websocket: WebSocket, lang_code: str = "en-IN"):
    """
    WebSocket endpoint for voice-driven billing flow.
    Client sends base64-encoded audio, server responds with text to speak.
    """
    client_ip = websocket.client.host if websocket.client else "unknown"
    print(f"🔌 Billing WebSocket connection from {client_ip}")
    await websocket.accept()
    print(f"✅ Billing WebSocket accepted for {lang_code}")
    
    try:
        print("⏳ Waiting for initial message...")
        initial_msg = await websocket.receive_json()
        print(f"📨 Received initial message: {initial_msg}")
        user_id = initial_msg.get("user_id")
        print(f"👤 User ID: {user_id}")
        
        await handle_billing_websocket(websocket, lang_code, user_id)
        
    except WebSocketDisconnect:
        print(f"❌ Client disconnected from billing (normal disconnect)")
    except json.JSONDecodeError as e:
        print(f"❌ JSON decode error: {e}")
        try:
            await websocket.send_json({
                "type": "error",
                "text": "Invalid JSON format",
                "step": "error"
            })
        except:
            pass
    except Exception as e:
        print(f"❌ Billing WebSocket connection error: {e}")
        import traceback
        traceback.print_exc()
        try:
            await websocket.send_json({
                "type": "error",
                "text": f"Server error: {str(e)}",
                "step": "error"
            })
            await websocket.close()
        except:
            pass


# ==================== BILLS API ENDPOINTS ====================

@app.get("/api/bills")
async def list_bills(user_id: int = None):
    """
    List all bills from the bills directory.
    Returns bills in SaleData format for frontend compatibility.
    """
    try:
        bills = get_all_bills(user_id)
        return JSONResponse({"bills": bills})
    except Exception as e:
        print(f"❌ Error listing bills: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/bills/{invoice_number}")
async def get_bill(invoice_number: str, user_id: int = None):
    """
    Get a specific bill by invoice number.
    Returns bill in SaleData format.
    """
    try:
        sale_data = get_bill_by_invoice(invoice_number, user_id)
        if not sale_data:
            raise HTTPException(status_code=404, detail=f"Bill {invoice_number} not found")
        return JSONResponse(sale_data)
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error getting bill {invoice_number}: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
