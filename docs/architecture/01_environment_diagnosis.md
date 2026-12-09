# 1. Diagnóstico do ambiente atual

Levantamento feito em 09/12/2026, antes de qualquer implementação de backend.

## Ferramentas disponíveis

| Ferramenta | Versão |
|---|---|
| Node.js | 22.23 |
| npm | 10.9 |
| Docker | 29.2 |
| Docker Compose | 5.0 |
| Python | 3 (usado só pelos scripts da landing) |

O diretório não é um repositório Git. A entrega exige o link de um repositório no GitHub, então o Git precisa ser inicializado antes da entrega.

## Estrutura existente

```
Trabalho final web/
├── frontend/          landing estática (HTML, CSS e JS puros)
│   ├── index.html     64 KB, 14 seções
│   ├── scripts/       42 arquivos JS (~8 mil linhas), namespace global window.Viajar
│   ├── styles/        22 arquivos CSS (~7 mil linhas)
│   ├── assets/        15 MB: ilustrações webp, fontes woff2, sons mp3/ogg
│   ├── serve.py       servidor estático de desenvolvimento
│   └── build_local_assets.py  gera localAssets.js para abrir via file://
├── backend/           vazio
├── docs/              requirements.md (requisitos do grupo) e prompt.md (diretriz)
└── ref/               referências de arte e prompts de geração de imagem
```

## O que a landing já entrega

- Identidade visual de papel recortado em camadas, com hero em WebGL, nuvens, cachoeira, gralha-azul voando com uma asa por quadro, trem e ondas entre seções.
- Rolagem guiada com freio macio (`glide.js`) e trilha sonora com som ambiente e efeitos (`sound.js`, `soundscape.js`).
- Seções: busca, destinos em destaque, benefícios, mapa ilustrado do Paraná (11 regiões e 399 municípios com contorno vetorial), temporadas, hospedagens na corda, Serra do Mar, planejamento, reserva, cartão-postal, fidelidade, sugestões, parceiros e perguntas.
- Dados embutidos em JS: `paranaData.js` (regiões, municípios e contornos), `catalogData.js` (hospedagens com acomodações, experiências), `journeyData.js` e `data.js` (destinos e textos).
- Fontes Source Serif 4 (títulos) e Fira Sans Condensed (texto).

## Limitações encontradas

1. **Tudo é estático.** Reserva, favoritos e planejamento vivem em `localStorage` (`storage.js`). Não há persistência real.
2. **Os dados são arrays fixos.** Pela regra 6 do prompt, eles precisam vir da API. Servem como fonte para os seeds.
3. **Não há build, tipagem nem testes.**
4. **Seções pedidas no item 4.1 que não existem:** barra promocional, depoimentos, conteúdo/blog e newsletter. A ausência de depoimentos foi intencional: a sessão de 01/12 rejeitou depoimentos inventados.
5. **Os tokens da landing divergem um pouco da paleta do prompt.** Por exemplo, `--clay: #cf4508` contra terracota `#c9470c`. A landing mantém os dela, e as áreas novas usam a paleta oficial do prompt.

## Ativos reaproveitáveis

- Mais de 120 ilustrações em `assets/images/journey/`: cartões de 27 cidades, hospedagens, experiências, marcos do mapa, selos, carimbos, gralha, trem, texturas de papel e máscaras de onda.
- Sons de interface prontos (favorito, erro, abrir e fechar gaveta, vazio).
- Contornos SVG das 11 regiões turísticas para o mapa interativo das telas internas.
