"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.transcribeAudio = void 0;
const groq_sdk_1 = __importDefault(require("groq-sdk"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const os_1 = __importDefault(require("os"));
const groq = new groq_sdk_1.default({ apiKey: process.env.GROQ_API_KEY });
const transcribeAudio = async (base64Audio) => {
    try {
        // Create a temporary file
        const tempFilePath = path_1.default.join(os_1.default.tmpdir(), `audio_${Date.now()}.mp3`);
        const buffer = Buffer.from(base64Audio, 'base64');
        fs_1.default.writeFileSync(tempFilePath, buffer);
        const transcription = await groq.audio.transcriptions.create({
            file: fs_1.default.createReadStream(tempFilePath),
            model: 'whisper-large-v3-turbo',
            response_format: 'verbose_json',
            language: 'pt',
        });
        // Clean up
        fs_1.default.unlinkSync(tempFilePath);
        return transcription.text;
    }
    catch (error) {
        console.error('Error transcribing audio:', error);
        throw new Error('Failed to transcribe audio');
    }
};
exports.transcribeAudio = transcribeAudio;
