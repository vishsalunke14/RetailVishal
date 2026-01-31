"""Core functionality for voice interface"""
from .speech import SpeechManager
from .language import LanguageManager
from .parser import CommandParser

__all__ = ['SpeechManager', 'LanguageManager', 'CommandParser']

