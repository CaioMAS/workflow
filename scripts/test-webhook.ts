import axios from 'axios';

const run = async () => {
  try {
    const payload = {
      instance: 'AgenteIA',
      data: {
        key: {
          remoteJid: '553898001014@s.whatsapp.net',
          fromMe: false,
          id: 'TEST_MSG_ID'
        },
        messageType: 'conversation',
        message: {
          conversation: 'Olá, gostaria de agendar um horário.'
        },
        pushName: 'Test User'
      },
      sender: '553898001014@s.whatsapp.net'
    };

    console.log('Sending webhook payload:', JSON.stringify(payload, null, 2));

    const response = await axios.post('http://localhost:3000/webhook', payload);

    console.log('Response:', response.data);
  } catch (error: any) {
    console.error('Error:', error.response?.data || error.message);
  }
};

run();
