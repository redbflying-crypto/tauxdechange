import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Middleware pour servir les fichiers statiques
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Fonction pour récupérer le taux de change depuis Yahoo Finance
async function getExchangeRate(from, to) {
  const symbol = `${from}${to}=X`;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}`;

  const response = await axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });

  const result = response.data.chart.result[0];
  const rate = result.meta.regularMarketPrice;

  return rate;
}

// Route pour obtenir le taux de change CHF/EUR
app.get('/api/rate/:from/:to', async (req, res) => {
  try {
    const { from, to } = req.params;
    const rate = await getExchangeRate(from.toUpperCase(), to.toUpperCase());

    res.json({
      from: from.toUpperCase(),
      to: to.toUpperCase(),
      rate: rate,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du taux:', error.message);
    res.status(500).json({
      error: 'Impossible de récupérer le taux de change',
      details: error.message
    });
  }
});

// Route pour convertir un montant
app.post('/api/convert', async (req, res) => {
  try {
    const { amount, from, to } = req.body;

    if (!amount || !from || !to) {
      return res.status(400).json({ error: 'Paramètres manquants' });
    }

    const rate = await getExchangeRate(from.toUpperCase(), to.toUpperCase());
    const convertedAmount = amount * rate;

    res.json({
      originalAmount: amount,
      originalCurrency: from.toUpperCase(),
      convertedAmount: convertedAmount.toFixed(2),
      targetCurrency: to.toUpperCase(),
      rate: rate,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Erreur lors de la conversion:', error.message);
    res.status(500).json({
      error: 'Impossible de effectuer la conversion',
      details: error.message
    });
  }
});

// Route par défaut
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
