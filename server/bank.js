// Banco de temas do Conexo. Cada palavra pertence a UM só tema, e temas que
// poderiam confundir de verdade (ex.: WhatsApp é rede social?) ficam em
// "conflitos" para nunca aparecerem juntos no mesmo tabuleiro.
// "vizinhos" são os temas de onde saem os coringas (pegadinhas justas):
// parecem do assunto, mas claramente não são do grupo.

export const THEMES = [
  {
    id: 'hardware', nome: 'Peças do PC', icone: '🧩',
    palavras: ['Processador', 'Memória RAM', 'Placa-mãe', 'Fonte', 'Cooler', 'Placa de vídeo', 'Gabinete', 'Pasta térmica', 'Dissipador', 'Placa de som'],
    vizinhos: ['entrada', 'saida', 'armazenamento', 'conexoes'],
    conflitos: ['celular', 'robotica'],
  },
  {
    id: 'entrada', nome: 'Entrada', icone: '⌨️',
    palavras: ['Teclado', 'Mouse', 'Microfone', 'Webcam', 'Scanner', 'Joystick', 'Touchpad', 'Mesa digital', 'Leitor biométrico'],
    vizinhos: ['saida', 'hardware', 'teclas', 'mouse'],
  },
  {
    id: 'saida', nome: 'Saída', icone: '🖨️',
    palavras: ['Monitor', 'Impressora', 'Caixa de som', 'Fone de ouvido', 'Projetor', 'Plotter', 'Televisão'],
    vizinhos: ['entrada', 'hardware', 'conexoes'],
  },
  {
    id: 'armazenamento', nome: 'Guardam arquivos', icone: '💾',
    palavras: ['Pen drive', 'Cartão SD', 'HD externo', 'DVD', 'Nuvem', 'CD', 'Disquete', 'Blu-ray'],
    vizinhos: ['hardware', 'medidas', 'arquivos'],
  },
  {
    id: 'navegadores', nome: 'Navegadores', icone: '🌐',
    palavras: ['Chrome', 'Firefox', 'Edge', 'Safari', 'Opera', 'Brave', 'Internet Explorer', 'Vivaldi'],
    vizinhos: ['sistemas', 'empresas', 'redes'],
  },
  {
    id: 'sistemas', nome: 'Sistemas operacionais', icone: '🪟',
    palavras: ['Windows', 'Linux', 'macOS', 'Android', 'iOS', 'ChromeOS', 'Ubuntu', 'iPadOS'],
    vizinhos: ['navegadores', 'empresas', 'area'],
  },
  {
    id: 'empresas', nome: 'Empresas', icone: '🏢',
    palavras: ['Google', 'Microsoft', 'Apple', 'Samsung', 'Intel', 'Nvidia', 'Meta', 'Amazon', 'Xiaomi', 'Dell'],
    vizinhos: ['sistemas', 'navegadores', 'escritorio'],
    conflitos: ['google'],
  },
  {
    id: 'redes', nome: 'Redes sociais', icone: '📱',
    palavras: ['Instagram', 'TikTok', 'Facebook', 'Pinterest', 'Kwai', 'Threads', 'LinkedIn', 'Snapchat', 'Reddit'],
    vizinhos: ['streaming', 'navegadores', 'empresas', 'postagens'],
    conflitos: ['mensagem'],
  },
  {
    id: 'mensagem', nome: 'Apps de mensagem', icone: '💬',
    palavras: ['WhatsApp', 'Telegram', 'Messenger', 'Discord', 'Signal', 'Skype', 'Slack', 'iMessage'],
    vizinhos: ['streaming', 'empresas'],
    conflitos: ['redes'],
  },
  {
    id: 'streaming', nome: 'Streaming', icone: '🎬',
    palavras: ['Netflix', 'Spotify', 'Disney+', 'Prime Video', 'Globoplay', 'Deezer', 'HBO Max', 'Crunchyroll', 'Twitch', 'Paramount+'],
    vizinhos: ['redes', 'mensagem', 'arquivos', 'jogos'],
    conflitos: ['google'],
  },
  {
    id: 'escritorio', nome: 'Programas de escritório', icone: '📝',
    palavras: ['Word', 'Excel', 'PowerPoint', 'Google Docs', 'Bloco de Notas', 'Planilhas Google', 'Apresentações Google', 'OneNote', 'LibreOffice'],
    vizinhos: ['arquivos', 'atalhos', 'empresas'],
    conflitos: ['google', 'edicao'],
  },
  {
    id: 'arquivos', nome: 'Tipos de arquivo', icone: '📄',
    palavras: ['.pdf', '.jpg', '.mp3', '.docx', '.png', '.mp4', '.exe', '.txt', '.zip', '.gif', '.xlsx', '.pptx'],
    vizinhos: ['escritorio', 'armazenamento', 'medidas'],
  },
  {
    id: 'teclas', nome: 'Teclas', icone: '🔣',
    palavras: ['Enter', 'Shift', 'Ctrl', 'Tab', 'Esc', 'Alt', 'Caps Lock', 'Backspace', 'Espaço', 'Num Lock', 'Insert'],
    vizinhos: ['atalhos', 'entrada', 'mouse'],
    conflitos: ['simbolos'],
  },
  {
    id: 'atalhos', nome: 'Comandos', icone: '✂️',
    palavras: ['Copiar', 'Colar', 'Recortar', 'Desfazer', 'Refazer', 'Salvar', 'Imprimir', 'Selecionar tudo', 'Localizar', 'Renomear'],
    vizinhos: ['teclas', 'escritorio', 'mouse'],
  },
  {
    id: 'conexoes', nome: 'Conexões', icone: '🔌',
    palavras: ['USB', 'HDMI', 'Wi-Fi', 'Bluetooth', 'Cabo de rede', 'VGA', 'DisplayPort', 'NFC', '5G', 'Cabo P2'],
    vizinhos: ['hardware', 'saida', 'armazenamento'],
    conflitos: ['internet'],
  },
  {
    id: 'medidas', nome: 'Tamanho de dados', icone: '📏',
    palavras: ['Bit', 'Byte', 'Kilobyte', 'Megabyte', 'Gigabyte', 'Terabyte', 'Petabyte'],
    vizinhos: ['armazenamento', 'arquivos'],
  },
  {
    id: 'linguagens', nome: 'Linguagens de programação', icone: '🐍',
    palavras: ['Python', 'Java', 'JavaScript', 'PHP', 'C++', 'Scratch', 'C#', 'Ruby', 'Swift', 'Kotlin', 'Lua'],
    vizinhos: ['arquivos', 'sistemas', 'escritorio', 'programar'],
  },
  {
    id: 'area', nome: 'Área de trabalho', icone: '🖥️',
    palavras: ['Lixeira', 'Barra de tarefas', 'Menu Iniciar', 'Ícone', 'Papel de parede', 'Janela', 'Relógio', 'Área de notificação'],
    vizinhos: ['sistemas', 'mouse', 'atalhos'],
    conflitos: ['celular'],
  },
  {
    id: 'mouse', nome: 'Ações do mouse', icone: '🖱️',
    palavras: ['Clique', 'Duplo clique', 'Arrastar', 'Rolar', 'Clique direito', 'Soltar', 'Segurar', 'Apontar'],
    vizinhos: ['entrada', 'atalhos', 'area'],
  },
  {
    id: 'perigos', nome: 'Perigos na internet', icone: '🦠',
    palavras: ['Vírus', 'Spam', 'Phishing', 'Malware', 'Golpe', 'Hacker', 'Cyberbullying', 'Fake news', 'Senha fraca', 'Cavalo de Troia', 'Ransomware'],
    vizinhos: ['redes', 'mensagem', 'navegadores'],
    conflitos: ['profissoes'],
  },

  // ---------------- novas ----------------
  {
    id: 'jogos', nome: 'Jogos', icone: '🎮',
    palavras: ['Minecraft', 'Roblox', 'Fortnite', 'Free Fire', 'Among Us', 'Tetris', 'Pac-Man', 'Pokémon GO', 'Subway Surfers', 'Stumble Guys'],
    vizinhos: ['consoles', 'streaming', 'empresas'],
  },
  {
    id: 'consoles', nome: 'Consoles', icone: '🕹️',
    palavras: ['PlayStation', 'Xbox', 'Nintendo Switch', 'Game Boy', 'Atari', 'Mega Drive', 'Wii', 'Super Nintendo', 'Steam Deck'],
    vizinhos: ['jogos', 'empresas', 'saida'],
    conflitos: ['computadores'],
  },
  {
    id: 'internet', nome: 'Palavras da internet', icone: '🔗',
    palavras: ['Site', 'Link', 'Download', 'Upload', 'Login', 'Logout', 'URL', 'Online', 'Offline', 'Domínio'],
    vizinhos: ['teclas', 'area', 'medidas'],
    conflitos: ['conexoes', 'google', 'postagens'],
  },
  {
    id: 'postagens', nome: 'Coisas das redes', icone: '👍',
    palavras: ['Curtir', 'Comentar', 'Compartilhar', 'Seguir', 'Postar', 'Story', 'Hashtag', 'Live', 'Feed', 'Meme'],
    vizinhos: ['redes', 'mensagem', 'streaming'],
    conflitos: ['internet'],
  },
  {
    id: 'profissoes', nome: 'Profissões da tecnologia', icone: '🧑‍💻',
    palavras: ['Programador', 'Designer', 'Técnico de TI', 'Youtuber', 'Streamer', 'Influenciador', 'Cientista de dados', 'Engenheiro de software', 'Testador de jogos'],
    vizinhos: ['jogos', 'linguagens', 'empresas'],
    conflitos: ['perigos'],
  },
  {
    id: 'programar', nome: 'Programação', icone: '🐞',
    palavras: ['Código', 'Bug', 'Algoritmo', 'Variável', 'Loop', 'Função', 'Condição', 'Compilar'],
    vizinhos: ['linguagens', 'robotica', 'ia'],
    conflitos: ['perigos'],
  },
  {
    id: 'ia', nome: 'Inteligência artificial', icone: '🤖',
    palavras: ['ChatGPT', 'Gemini', 'Copilot', 'Alexa', 'Siri', 'Claude', 'Chatbot', 'Assistente virtual'],
    vizinhos: ['empresas', 'programar', 'robotica'],
    conflitos: ['google'],
  },
  {
    id: 'celular', nome: 'Coisas do celular', icone: '📲',
    palavras: ['Capinha', 'Película', 'Carregador', 'Bateria', 'Modo avião', 'Lanterna', 'Bloqueio de tela', 'Botão de volume', 'Selfie'],
    vizinhos: ['postagens', 'mensagem', 'jogos'],
    conflitos: ['area', 'computadores', 'hardware'],
  },
  {
    id: 'google', nome: 'Apps do Google', icone: '🔎',
    palavras: ['Gmail', 'Google Maps', 'YouTube', 'Google Classroom', 'Google Meet', 'Google Agenda', 'Google Tradutor', 'Google Fotos'],
    vizinhos: ['mensagem', 'redes', 'edicao'],
    conflitos: ['escritorio', 'streaming', 'empresas', 'ia', 'internet', 'navegadores', 'sistemas'],
  },
  {
    id: 'edicao', nome: 'Edição de foto e vídeo', icone: '🎨',
    palavras: ['Paint', 'Photoshop', 'Canva', 'CapCut', 'Figma', 'GIMP', 'Premiere', 'InShot', 'Illustrator'],
    vizinhos: ['arquivos', 'redes', 'jogos'],
    conflitos: ['escritorio'],
  },
  {
    id: 'simbolos', nome: 'Símbolos do teclado', icone: '#️⃣',
    palavras: ['Arroba', 'Asterisco', 'Porcentagem', 'Cifrão', 'Til', 'Barra', 'Hífen', 'Underline', 'Aspas', 'Parênteses'],
    vizinhos: ['atalhos', 'mouse', 'arquivos'],
    conflitos: ['teclas'],
  },
  {
    id: 'computadores', nome: 'Tipos de computador', icone: '💻',
    palavras: ['Notebook', 'Computador de mesa', 'Tablet', 'Chromebook', 'Smartphone', 'Smartwatch'],
    vizinhos: ['sistemas', 'hardware', 'saida'],
    conflitos: ['celular', 'consoles'],
  },
  {
    id: 'robotica', nome: 'Robótica', icone: '🦾',
    palavras: ['Arduino', 'Sensor', 'Motor', 'LED', 'Protoboard', 'Jumper', 'Resistor', 'Micro:bit'],
    vizinhos: ['programar', 'ia', 'profissoes'],
    conflitos: ['hardware'],
  },
];

export const THEME_BY_ID = new Map(THEMES.map((t) => [t.id, t]));

export const DEFAULT_THEMES = [
  'hardware', 'entrada', 'saida', 'navegadores', 'sistemas', 'teclas',
  'conexoes', 'armazenamento', 'jogos', 'redes', 'atalhos', 'mouse',
];

export function conflict(a, b) {
  if (a === b) return true;
  const ta = THEME_BY_ID.get(a);
  const tb = THEME_BY_ID.get(b);
  return Boolean(ta?.conflitos?.includes(b) || tb?.conflitos?.includes(a));
}

// Versão enxuta enviada para a tela de criação da sala.
export function publicThemes() {
  return THEMES.map(({ id, nome, icone, palavras }) => ({ id, nome, icone, exemplo: palavras.slice(0, 3), total: palavras.length }));
}
