// Banco de temas do Conexo. Cada palavra pertence a UM só tema, e temas que
// poderiam confundir de verdade (ex.: WhatsApp é rede social?) ficam em
// "conflitos" para nunca aparecerem juntos no mesmo tabuleiro.
// "vizinhos" são os temas de onde saem os coringas (pegadinhas justas).

export const THEMES = [
  {
    id: 'hardware', nome: 'Peças do PC', icone: '🧩',
    palavras: ['Processador', 'Memória RAM', 'Placa-mãe', 'Fonte', 'Cooler', 'Placa de vídeo', 'Gabinete'],
    vizinhos: ['entrada', 'saida', 'armazenamento', 'conexoes'],
  },
  {
    id: 'entrada', nome: 'Entrada', icone: '⌨️',
    palavras: ['Teclado', 'Mouse', 'Microfone', 'Webcam', 'Scanner', 'Joystick'],
    vizinhos: ['saida', 'hardware', 'teclas', 'mouse'],
  },
  {
    id: 'saida', nome: 'Saída', icone: '🖨️',
    palavras: ['Monitor', 'Impressora', 'Caixa de som', 'Fone de ouvido', 'Projetor'],
    vizinhos: ['entrada', 'hardware', 'conexoes'],
  },
  {
    id: 'armazenamento', nome: 'Guardam arquivos', icone: '💾',
    palavras: ['Pen drive', 'Cartão SD', 'HD externo', 'DVD', 'Nuvem', 'CD'],
    vizinhos: ['hardware', 'medidas', 'arquivos'],
  },
  {
    id: 'navegadores', nome: 'Navegadores', icone: '🌐',
    palavras: ['Chrome', 'Firefox', 'Edge', 'Safari', 'Opera', 'Brave'],
    vizinhos: ['sistemas', 'empresas', 'redes'],
  },
  {
    id: 'sistemas', nome: 'Sistemas operacionais', icone: '🪟',
    palavras: ['Windows', 'Linux', 'macOS', 'Android', 'iOS', 'ChromeOS'],
    vizinhos: ['navegadores', 'empresas', 'area'],
  },
  {
    id: 'empresas', nome: 'Empresas', icone: '🏢',
    palavras: ['Google', 'Microsoft', 'Apple', 'Samsung', 'Intel', 'Nvidia'],
    vizinhos: ['sistemas', 'navegadores', 'escritorio'],
  },
  {
    id: 'redes', nome: 'Redes sociais', icone: '📱',
    palavras: ['Instagram', 'TikTok', 'Facebook', 'Pinterest', 'Kwai', 'Threads'],
    vizinhos: ['streaming', 'navegadores', 'empresas'],
    conflitos: ['mensagem'],
  },
  {
    id: 'mensagem', nome: 'Apps de mensagem', icone: '💬',
    palavras: ['WhatsApp', 'Telegram', 'Messenger', 'Discord', 'Signal'],
    vizinhos: ['streaming', 'empresas'],
    conflitos: ['redes'],
  },
  {
    id: 'streaming', nome: 'Streaming', icone: '🎬',
    palavras: ['Netflix', 'Spotify', 'Disney+', 'Prime Video', 'Globoplay', 'Deezer'],
    vizinhos: ['redes', 'mensagem', 'arquivos'],
  },
  {
    id: 'escritorio', nome: 'Programas de escritório', icone: '📝',
    palavras: ['Word', 'Excel', 'PowerPoint', 'Google Docs', 'Bloco de Notas', 'Planilhas Google'],
    vizinhos: ['arquivos', 'atalhos', 'empresas'],
  },
  {
    id: 'arquivos', nome: 'Tipos de arquivo', icone: '📄',
    palavras: ['.pdf', '.jpg', '.mp3', '.docx', '.png', '.mp4', '.exe'],
    vizinhos: ['escritorio', 'armazenamento', 'medidas'],
  },
  {
    id: 'teclas', nome: 'Teclas', icone: '🔣',
    palavras: ['Enter', 'Shift', 'Ctrl', 'Tab', 'Esc', 'Alt', 'Caps Lock'],
    vizinhos: ['atalhos', 'entrada', 'mouse'],
  },
  {
    id: 'atalhos', nome: 'Comandos', icone: '✂️',
    palavras: ['Copiar', 'Colar', 'Recortar', 'Desfazer', 'Salvar', 'Imprimir'],
    vizinhos: ['teclas', 'escritorio', 'mouse'],
  },
  {
    id: 'conexoes', nome: 'Conexões', icone: '🔌',
    palavras: ['USB', 'HDMI', 'Wi-Fi', 'Bluetooth', 'Cabo de rede', 'VGA'],
    vizinhos: ['hardware', 'saida', 'armazenamento'],
  },
  {
    id: 'medidas', nome: 'Tamanho de dados', icone: '📏',
    palavras: ['Bit', 'Byte', 'Kilobyte', 'Megabyte', 'Gigabyte', 'Terabyte'],
    vizinhos: ['armazenamento', 'arquivos'],
  },
  {
    id: 'linguagens', nome: 'Linguagens de programação', icone: '🐍',
    palavras: ['Python', 'Java', 'JavaScript', 'PHP', 'C++', 'Scratch'],
    vizinhos: ['arquivos', 'sistemas', 'escritorio'],
  },
  {
    id: 'area', nome: 'Área de trabalho', icone: '🖥️',
    palavras: ['Lixeira', 'Barra de tarefas', 'Menu Iniciar', 'Ícone', 'Papel de parede'],
    vizinhos: ['sistemas', 'mouse', 'atalhos'],
  },
  {
    id: 'mouse', nome: 'Ações do mouse', icone: '🖱️',
    palavras: ['Clique', 'Duplo clique', 'Arrastar', 'Rolar', 'Clique direito'],
    vizinhos: ['entrada', 'atalhos', 'area'],
  },
  {
    id: 'perigos', nome: 'Perigos na internet', icone: '🦠',
    palavras: ['Vírus', 'Spam', 'Phishing', 'Malware', 'Golpe', 'Hacker'],
    vizinhos: ['redes', 'mensagem', 'navegadores'],
  },
];

export const THEME_BY_ID = new Map(THEMES.map((t) => [t.id, t]));

export const DEFAULT_THEMES = ['hardware', 'entrada', 'saida', 'navegadores', 'sistemas', 'teclas', 'conexoes', 'armazenamento'];

export function conflict(a, b) {
  if (a === b) return true;
  const ta = THEME_BY_ID.get(a);
  const tb = THEME_BY_ID.get(b);
  return Boolean(ta?.conflitos?.includes(b) || tb?.conflitos?.includes(a));
}

// Versão enxuta enviada para a tela de criação da sala.
export function publicThemes() {
  return THEMES.map(({ id, nome, icone, palavras }) => ({ id, nome, icone, exemplo: palavras.slice(0, 3) }));
}
