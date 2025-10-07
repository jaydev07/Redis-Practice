const express = require('express');
const redis = require('redis');
const axios = require('axios');

const app = express();
const client = redis.createClient({
  host: '127.0.0.1',
  port: 6379,
});
client.on('error', (err) => {
  console.log('Error ' + err);
});

// Cache as a meddileware
const getFromCache = async (req, res, next) => {
    const userName = req.params.userName;

    try {

        const repoCount = await client.get(userName);

        if (repoCount) {
            console.log("Fetched from cache");
            return res.json({repos: repoCount});
        }

        next();
    } catch (error) {
        console.log(error);
        res.status(500).send('Error fetching data');
    }
};

const getRepoCount = async (req, res) => {
    const userName = req.params.userName;
    try {
        const response = await axios.get(`https://api.github.com/users/${userName}`);
        const data = response.data;

        const repoCount = data.public_repos;

        await client.setEx(userName, 20, JSON.stringify(repoCount));

        res.json({
            repos: repoCount
        });
    } catch (error) {
        console.log(error);
        res.status(500).send('Error fetching data');
    }
};

app.get('/api/users/:userName/repos', getFromCache, getRepoCount);

client.connect()
    .then(() => {
            app.listen(3000, () => {
            console.log('Server is running on port 3000');
        })
    }).catch(err => {
        console.log('Error connecting to redis', err);
    });
