#!/usr/bin/env python3
"""
Voice Agent Launcher
Launches the voice-powered retail management system
"""

import sys
import os

# Add the ai directory to Python path
sys.path.insert(0, os.path.dirname(__file__))

# Now import and run the main application
from src.main import main

if __name__ == '__main__':
    main()
