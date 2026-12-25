const twilio = require("twilio");
const { CircuitBreaker } = require("../utils/circuitBreaker");

const smsBreaker = new CircuitBreaker({
  name: "twilio-sms",
  failureThreshold: 3,
  resetTimeoutMs: 30000,
});

const { TWILIO_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER } = process.env;

let client = null;

if (TWILIO_SID && TWILIO_AUTH_TOKEN) {
  client = twilio(TWILIO_SID, TWILIO_AUTH_TOKEN);
}

async function sendEmergencySMS({
  to,
  userName = "TrailGuard user",
  latitude,
  longitude,
}) {
  if (!client) {
    throw new Error("Twilio is not configured");
  }

  if (!to) {
    throw new Error("Emergency contact phone number is missing");
  }

  let locationText = "Location unavailable";

  if (latitude != null && longitude != null) {
    const mapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;

    locationText = mapsUrl;
  }

  const body =
    `TRAILGUARD SOS: ${userName} needs help. ` +
    (latitude != null && longitude != null
      ? `https://maps.google.com/?q=${latitude},${longitude}`
      : "Location unavailable");

  const message = await smsBreaker.execute(() =>
    client.messages.create({
      body,
      from: TWILIO_PHONE_NUMBER,
      to,
    }),
  );

  console.info("emergency_sms_sent", { sid: message.sid });

  return {
    success: true,
    sid: message.sid,
  };
}

module.exports = {
  sendEmergencySMS,
};
