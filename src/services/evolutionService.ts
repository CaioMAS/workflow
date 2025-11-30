import axios from 'axios';

export const sendText = async (instance: string, remoteJid: string, text: string) => {
  try {
    const url = `${process.env.EVOLUTION_API_URL}/message/sendText/${instance}`;
    await axios.post(
      url,
      {
        number: remoteJid,
        text: text,
        delay: 3000,
        linkPreview: false
      },
      {
        headers: {
          apikey: process.env.EVOLUTION_API_KEY,
        },
      }
    );
  } catch (error) {
    console.error('Error sending text message:', error);
    throw new Error('Failed to send text message');
  }
};

export const getMediaBase64 = async (instance: string, messageId: string): Promise<string> => {
    try {
        // Note: Check the exact endpoint for your Evolution API version
        // This is based on the N8N node "get-media-base64"
        const url = `${process.env.EVOLUTION_API_URL}/chat/getBase64FromMediaMessage/${instance}`;
        const response = await axios.post(
            url,
            {
                message: {
                    id: messageId
                },
                convertToMp4: false
            },
            {
                headers: {
                    apikey: process.env.EVOLUTION_API_KEY,
                },
            }
        );
        return response.data.base64; 
    } catch (error) {
        console.error('Error getting media base64:', error);
        throw new Error('Failed to get media base64');
    }
}
