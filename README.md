# Bol-Bill
### Voice-First Billing and Digital Khata for Small Businesses

Bol-Bill is a voice-enabled billing and digital khata application designed for small businesses and independent service professionals in India. It simplifies everyday billing by allowing users to describe transactions through voice input rather than manually entering every detail.

The application is designed around natural interactions in Hindi, Marathi, and Hinglish, helping users manage bills and customer payment records through a simple interface.

**Built for:** Wispr AI Buildathon 2026

**Repository:** [NehaaHalwai/bol-bill](https://github.com/NehaaHalwai/bol-bill)

---

## Problem Statement

Small business owners and independent professionals often rely on handwritten bills and physical notebooks to record transactions and track outstanding payments. These manual processes can be time-consuming and make transaction management difficult.

Bol-Bill explores a voice-first approach to make billing and customer record management more accessible.

## Key Features

- **Voice-Based Billing:** Capture transaction details through spoken input.
- **Multilingual Interaction:** Designed for Hindi, Marathi, and Hinglish voice input.
- **Transaction Parsing:** Convert recognized speech into structured billing information.
- **Bill Review and Editing:** Review and modify interpreted transaction details.
- **Digital Khata:** Manage customer-wise transaction and pending-payment records.
- **WhatsApp Sharing:** Share bill details with customers through WhatsApp.
- **Simple User Interface:** Designed for everyday use by local businesses and service professionals.

## Target Users

- Electricians and plumbers
- Tailors and independent service providers
- Local shop owners
- Small business operators
- Professionals who manage customer payments

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Voice Input | Web Speech API |
| Application Logic | JavaScript |
| Containerization | Docker |
| Web Server | Nginx |
| Container Orchestration | Docker Compose |

## Application Workflow

1. The user provides a transaction description through voice input.
2. The browser processes speech using its speech recognition capabilities.
3. Recognized text is passed to the application's processing logic.
4. The parser interprets the transaction details.
5. Structured information is presented for review and correction.
6. The user can use the available billing, khata, and sharing functionality.

## Project Structure

```text
bol-bill/
├── index.html
├── Dockerfile
├── docker-compose.yml
├── README.md
└── src/
    ├── app.js
    ├── deva.js
    ├── khata.js
    ├── numbers.js
    ├── parser.js
    └── voice.js
```

| File | Description |
|---|---|
| `index.html` | Main application interface |
| `app.js` | Application logic and interactions |
| `voice.js` | Voice input handling |
| `parser.js` | Transaction text parsing |
| `numbers.js` | Number processing utilities |
| `deva.js` | Devanagari text processing |
| `khata.js` | Customer khata functionality |
| `Dockerfile` | Nginx-based container configuration |
| `docker-compose.yml` | Local container configuration |

## Installation and Setup

### Prerequisites

- Git
- Docker Desktop
- A modern web browser

### 1. Clone the repository

```bash
git clone https://github.com/NehaaHalwai/bol-bill.git
```

### 2. Navigate to the project directory

```bash
cd bol-bill
```

### 3. Build and run using Docker Compose

```bash
docker compose up --build
```

This command builds the Docker image and starts the application using Nginx.

### 4. Access the application

Open your browser and navigate to:

```text
http://localhost:3000
```

### 5. Stop the application

```bash
docker compose down
```

## Voice Input Requirements

Bol-Bill uses browser-based speech recognition. For voice functionality:

- Use a browser that supports the Web Speech API, such as a compatible version of Chrome or Edge.
- Allow microphone access when prompted.
- Ensure the microphone is connected and working.
- Speech recognition may require an active internet connection depending on browser implementation.

Voice recognition and transaction parsing may vary depending on language, accent, pronunciation, and browser support. Review interpreted transaction details before confirming them.

## Future Scope

- Improve multilingual speech recognition and transaction parsing.
- Add PDF invoice generation.
- Introduce secure cloud-based data storage and synchronization.
- Provide transaction history and business analytics.
- Explore offline-first functionality.
- Expand support for additional Indian languages.

## Project Status

Bol-Bill is a hackathon prototype. Its current implementation demonstrates the core concept of voice-assisted billing and digital customer records. Further development is required before production use.

## Contributing

Contributions and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Commit and push your changes.
5. Submit a pull request.

## License

No open-source license has been specified for this repository yet. All rights are reserved by the repository owner unless a license is added.

---

**Developed for Wispr AI Buildathon 2026.**