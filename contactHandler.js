import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const sns = new SNSClient({ region: "us-east-1" });

const ALLOWED_ORIGINS = [
  'https://creativeconcepts.us.com',
  'https://d325amycnrplro.cloudfront.net',
  'null'
];

const getCorsHeaders = (requestOrigin) => ({
  'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(requestOrigin) ? requestOrigin : ALLOWED_ORIGINS[0],
  'Access-Control-Allow-Methods': 'OPTIONS, POST',
  'Access-Control-Allow-Headers': 'Content-Type, X-Amz-Date, Authorization, X-Api-Key, X-Amz-Security-Token',
  'Access-Control-Max-Age': '3600',
});

export const handler = async (event) => {
  console.log("HTTP Method:", event.requestContext.http.method);
  const requestOrigin = event.headers['origin'] || event.headers['Origin'] || '';
  const CORS_HEADERS = getCorsHeaders(requestOrigin);

  if (event.requestContext.http.method === 'OPTIONS') {
    return { statusCode: 200, headers: CORS_HEADERS, body: '' };
  }

  try {
    const contentType = event.headers['content-type'] || event.headers['Content-Type'] || '';
    let body = '';

    if (contentType.includes('application/json')) {
      body = JSON.parse(event.body);
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      body = Object.fromEntries(
        new URLSearchParams(Buffer.from(event.body, 'base64').toString('utf8'))
      );
    }

    const { name, email, phone, service, hear, customerMessage } = body;
    if (!name || !email || !phone || !service || !hear || !customerMessage) {
      return {
        statusCode: 400,
        headers: CORS_HEADERS,
        body: JSON.stringify({ error: 'Missing required fields' }),
      };
    }

    const params = {
      TopicArn: 'arn:aws:sns:us-east-1:471112701784:emailContactSender',
      Subject: `Contact From: ${name}`,
      Message: `Name: ${name}\nEmail: ${email}\nPhone: ${phone}\nService: ${service}\nHeard about us: ${hear}\n\nMessage:\n${customerMessage}`,
    };

    await sns.send(new PublishCommand(params));

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ success: true }),
    };
  } catch (err) {
    console.error('Error:', err);
    return {
      statusCode: 500,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Failed to send email' }),
    };
  }
};
