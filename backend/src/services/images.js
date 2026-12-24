const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const { httpError } = require('../utils');

const UPLOAD_DIR = path.resolve(__dirname, '../../uploads');

// Large photos are shrunk to fit this box before they are stored
const STORED_SIZE = 'c_limit,h_2000,w_2000';
// Visitors get the lightest format and quality their browser can show
const DELIVERY = 'f_auto,q_auto';

const saveLocally = async (buffer, extension) => {
  const name = `${crypto.randomUUID()}.${extension}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
  return `/uploads/${name}`;
};

// https://cloudinary.com/documentation/authentication_signatures
const sign = (params, apiSecret) => {
  const text = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join('&');
  return crypto.createHash('sha1').update(text + apiSecret).digest('hex');
};

const saveToCloudinary = async (buffer, extension, { cloudName, apiKey, apiSecret }) => {
  const params = {
    public_id: `libas-products/${crypto.randomUUID()}`,
    timestamp: Math.floor(Date.now() / 1000),
    transformation: STORED_SIZE,
  };
  const form = new FormData();
  for (const [key, value] of Object.entries(params)) form.append(key, String(value));
  form.append('api_key', apiKey);
  form.append('signature', sign(params, apiSecret));
  form.append('file', new Blob([buffer]), `photo.${extension}`);

  let response;
  let data;
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      { method: 'POST', body: form, signal: AbortSignal.timeout(60_000) }
    );
    data = await response.json();
  } catch (error) {
    console.error('Cloudinary upload failed:', error.message);
    throw httpError(502, 'Could not reach the photo storage. Please try again');
  }

  if (!response.ok || !data.secure_url) {
    const reason = data.error?.message || `status ${response.status}`;
    console.error(`Cloudinary refused an upload (${response.status}):`, reason);
    // 400 is about the photo itself, such as too many megapixels. A 401 must not
    // reach the browser as one: it would treat it as an expired sign-in.
    if (response.status === 400) throw httpError(400, reason);
    throw httpError(502, 'The photo storage refused the upload. Check the Cloudinary settings');
  }
  return data.secure_url.replace('/image/upload/', `/image/upload/${DELIVERY}/`);
};

// Returns the address to store on the product
const saveImage = (buffer, extension, cloudinary) =>
  cloudinary ? saveToCloudinary(buffer, extension, cloudinary) : saveLocally(buffer, extension);

module.exports = { saveImage, sign };
