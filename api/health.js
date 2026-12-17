module.exports = (req, res) => {
  res.status(200).json({
    ok: true,
    service: 'contra-vanguard',
    transport: 'webrtc-p2p',
    timestamp: Date.now()
  });
};
