# Peças que faltam

O site funciona sem elas. Os cartões de cidades, hospedagens, experiências e leituras passaram a usar cenas próprias geradas no z-image local; o que ainda usa recorte aproximado são só os marcos pequenos do mapa.

Como enviar: PNG na pasta `ref/new/`, com o nome indicado. Recortes com fundo transparente em 1024 × 1024.

Estilo, para colar no início de todos os prompts:

> Ilustração em relevo esculpido, argila e papel em camadas, formas arredondadas com sulcos finos que acompanham o volume, copas de árvore em tufos redondos, nuvens entalhadas, sombras verde-petróleo e verde-mata, realces oliva, laranja barro (#CF4A0A), âmbar e creme (#F4E2C4), luz lateral quente de fim de tarde, textura fosca feita à mão, sem texto, sem logotipo, sem moldura.

## Marcos recortados para o mapa (fundo transparente)

| Arquivo | Cena |
| --- | --- |
| `landmark_cathedral.png` | Catedral de Maringá, só a torre cônica |
| `landmark_coffee.png` | Ramo de café com frutos vermelhos |
| `landmark_turbine.png` | Duas turbinas eólicas sobre um morro |
| `landmark_ukrainian_church.png` | Igreja ucraniana com cúpulas |
| `landmark_lake.png` | Barco pequeno em lago com ondas de papel |
| `landmark_lamb_pit.png` | Panela de barro sobre brasas em um buraco de pedra |

## Cartões gerados no z-image

Modelo local em `z-image`, oito passos, 928 × 432 por cartão. Para trocar algum, gere com o estilo acima e salve em `frontend/public/assets/images/journey/` com o mesmo nome; depois rode `python3 -B frontend/tools/build_local_assets.py`.

| Grupo | Arquivos |
| --- | --- |
| Cidades | `card-*.webp` em `frontend/public/assets/images/journey/` |
| Hospedagens | `stay-*.webp` |
| Experiências | `experience-*.webp` |
| Leituras | `story-barreado.webp`, `story-jay.webp` |
| Fotos do caderno | `photo-river.webp`, `photo-sunset.webp`, `photo-falls.webp` |
| Flores recortadas | `flowers-clay.webp` |

As cinco cenas `frontend/public/assets/images/card-*.webp` (Foz, Curitiba, Vila Velha, Prudentópolis e Guarapuava) vieram das referências e continuam.

## Já entregues

| Peça | Folha de origem | Arquivo no site |
| --- | --- | --- |
| Selo | Folha de Selos, Aves e Trem de Papel-2 | `frontend/public/assets/images/journey/stamp.webp` |
| Carimbo | Gralha-azul, montanhas e trem vintage-1 | `frontend/public/assets/images/journey/postmark.webp` |
| Gralha voando | Folha de Selos, Aves e Trem de Papel-2, corrigida para uma asa em `ref/new/blue-jay-single-wing.png` | `frontend/public/assets/images/journey/bird-*.webp` |
| Gralha pousada | recortada do selo | `frontend/public/assets/images/journey/gralha.webp` |
| Serra do rodapé | Folha de Selos, Aves e Trem de Papel-2 | `frontend/public/assets/images/journey/dusk-range.webp` |
| Trem | Gralha-azul, montanhas e trem vintage-1 | `frontend/public/assets/images/journey/train*.webp` |
