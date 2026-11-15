# Marca Plasma — símbolo "Do zero"

O símbolo é o ∅ (conjunto vazio, o "zero" da matemática) com a barra virando uma seta para cima:
**do zero à aprovação**. Já aplicado no site (topo, rodapé, login, boas-vindas, favicon e ícone do app).

## Cores

| Nome           | Hex       | Uso                                      |
|----------------|-----------|------------------------------------------|
| Ouro           | `#C9A227` | Círculo do símbolo em fundo escuro, fundo do perfil |
| Ouro escuro    | `#B08A10` | Círculo do símbolo em fundo claro        |
| Tinta          | `#10121A` | Fundo escuro, seta e texto em fundo claro |
| Creme          | `#F3F1EA` | Seta e texto em fundo escuro             |
| Papel          | `#FAFAF7` | Fundo claro                              |

Nome: **Plasma**, com P maiúsculo, em **Space Grotesk Bold**, espaçamento −4%. Nos SVGs o texto já está convertido em desenho, então não precisa ter a fonte instalada.

## Arquivos

- `svg/plasma-simbolo*.svg` e `svg/plasma-marca*.svg` — símbolo sozinho e símbolo + nome, com fundo transparente:
  - sem sufixo: para fundo escuro
  - `-fundo-claro`: para fundo claro
  - `-preto` / `-branco`: uma cor só (camiseta, carimbo, marca-d'água de vídeo)
- `redes/perfil-dourado-1080.png` — foto de perfil principal (Instagram, TikTok, YouTube, LinkedIn). O símbolo cabe no recorte redondo.
- `redes/perfil-escuro-1080.png` — alternativa escura.
- `redes/capa-1500x500.png` — capa do X e LinkedIn.
- `redes/capa-youtube-2560x1440.png` — capa do YouTube, com o texto dentro da área segura (aparece inteiro no celular).
- `redes/post-questao-1080.png` — exemplo de post "Questão do dia" (resposta: c) 13).
- `site/` — favicon e ícones do app (cópias em uso: `src/app/icon.svg` e `src/app/apple-icon.png`).

## Regras rápidas

- Espaço livre em volta do símbolo: pelo menos a espessura da seta de cada lado.
- Tamanho mínimo: 16 px para o símbolo e 80 px de largura para símbolo + nome.
- Não girar, não trocar as cores entre si, não colocar o símbolo dourado sobre fundo dourado.

## Regerar

`_gerador/gerar.js` gera todos os arquivos. Precisa de `opentype.js`, `@fontsource/space-grotesk` e `@fontsource/inter` instalados ao lado dele, e usa o `sharp` do projeto.
