CREATE TABLE users(
id SERIAL PRIMARY KEY,
name TEXT,
email TEXT UNIQUE,
password TEXT,
score INTEGER DEFAULT 0
);

CREATE TABLE countries(
id SERIAL PRIMARY KEY,
country_name TEXT,
capital TEXT
);