const nodemailer = require('nodemailer');
const { google } = require('googleapis');

function requiredEnv(name){
  const v = process.env[name];
  if(!v) throw new Error(`${name}_required`);
  return v;
}

function getOAuthClient(){
  const clientId = requiredEnv('GOOGLE_CLIENT_ID');
  const clientSecret = requiredEnv('GOOGLE_CLIENT_SECRET');
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'https://developers.google.com/oauthplayground';
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

async function getAccessToken(){
  const refreshToken = requiredEnv('GOOGLE_REFRESH_TOKEN');
  const oAuth2Client = getOAuthClient();
  oAuth2Client.setCredentials({ refresh_token: refreshToken });
  const r = await oAuth2Client.getAccessToken();
  const token = (typeof r === 'string') ? r : (r && r.token);
  if(!token) throw new Error('gmail_access_token_failed');
  return token;
}

async function createTransport(){
  const user = requiredEnv('GMAIL_USER');
  const clientId = requiredEnv('GOOGLE_CLIENT_ID');
  const clientSecret = requiredEnv('GOOGLE_CLIENT_SECRET');
  const refreshToken = requiredEnv('GOOGLE_REFRESH_TOKEN');
  const accessToken = await getAccessToken();

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      type: 'OAuth2',
      user,
      clientId,
      clientSecret,
      refreshToken,
      accessToken
    }
  });
}

async function sendMail({ to, subject, html, text, fromName, replyTo }){
  const user = requiredEnv('GMAIL_USER');
  const transport = await createTransport();
  const from = fromName ? `"${fromName.replace(/"/g,'')}" <${user}>` : user;
  const info = await transport.sendMail({
    from,
    to,
    subject,
    html: html || undefined,
    text: text || undefined,
    replyTo: replyTo || undefined
  });
  return info;
}

function gmailStatus(){
  const required = ['GMAIL_USER','GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','GOOGLE_REFRESH_TOKEN'];
  const missing = required.filter(k => !process.env[k]);
  return {
    ok: missing.length===0,
    missing
  };
}

module.exports = { sendMail, gmailStatus };
