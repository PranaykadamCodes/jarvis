#!/usr/bin/env python3
import argparse
import os
import sys

try:
	from TTS.api import TTS  # type: ignore
except Exception as e:
	print(f"ERROR: Coqui TTS not available: {e}", file=sys.stderr)
	sys.exit(2)


def main() -> int:
	parser = argparse.ArgumentParser()
	parser.add_argument("--model", required=True)
	parser.add_argument("--text", required=True)
	parser.add_argument("--out", required=True)
	parser.add_argument("--speaker", default=None)
	parser.add_argument("--speed", type=float, default=1.0)
	parser.add_argument("--sample_rate", type=int, default=None)
	args = parser.parse_args()

	os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
	tts = TTS(model_name=args.model)
	try:
		# Prefer explicit speaker if supported
		tts.tts_to_file(text=args.text, file_path=args.out, speaker=args.speaker, speed=args.speed)
	except TypeError:
		# Retry without speaker parameter
		tts.tts_to_file(text=args.text, file_path=args.out, speed=args.speed)

	if not os.path.exists(args.out) or os.path.getsize(args.out) == 0:
		print("ERROR: No audio generated", file=sys.stderr)
		return 1
	return 0


if __name__ == "__main__":
	sys.exit(main())
