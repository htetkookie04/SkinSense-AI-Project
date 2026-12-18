const axios = require('axios')

// Connect this client to the actual FastAPI inference contract once the AI team confirms it.
async function requestPrediction(imagePath) {
  const baseURL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000'
  const response = await axios.post(`${baseURL}/predict`, { imagePath })
  return response.data
}

module.exports = { requestPrediction }
