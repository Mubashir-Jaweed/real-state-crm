export const sendSMS = async ({ phone, message }) => {
  try {
    // API Call to SMS Gateway here
    console.log(`Sending SMS to ${phone}: ${message}`);
    return { success: true, providerRef: 'SMS_REF' };
  } catch (error) { return { success: false, error: error.message }; }
};
