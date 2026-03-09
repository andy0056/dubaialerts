fetch('http://localhost:5177')
  .then(res => console.log('Fetch success:', res.status))
  .catch(err => console.error('Fetch error:', err.message));
