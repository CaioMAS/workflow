import Groq from 'groq-sdk';
import fs from 'fs';
import path from 'path';
import os from 'os';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export const transcribeAudio = async (base64Audio: string): Promise<string> => {
  try {
    // Create a temporary file
    const tempFilePath = path.join(os.tmpdir(), `audio_${Date.now()}.mp3`);
    const buffer = Buffer.from(base64Audio, 'base64');
    fs.writeFileSync(tempFilePath, buffer);

    const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(tempFilePath),
      model: 'whisper-large-v3-turbo',
      response_format: 'verbose_json',
      language: 'pt',
    });

    // Clean up
    fs.unlinkSync(tempFilePath);

    return transcription.text;
  } catch (error) {
    console.error('Error transcribing audio:', error);
    throw new Error('Failed to transcribe audio');
  }
};
