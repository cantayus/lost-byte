#!/usr/bin/env python3
"""Render the campus and chapter recordings. See melodic_score.py for notation."""
from melodic_score import ROUTES, TUNES, main

if __name__ == '__main__':
    main(key for key in TUNES if key not in ROUTES)
