# Portfólio Filmes de Fronteira — instruções para o Claude

Site de portfólio de curtas (EN, PT, ES), publicado em GitHub Pages em
https://portfolio.filmesdefronteira.com/ . Ele é estático e não tem servidor.

## Onde mexer

| O que mudar | Arquivo | Precisa gerar a página? |
|---|---|---|
| Títulos, sinopses, festivais, prêmios, tags, ficha técnica, status WIP, textos da interface | `data/*.csv` | Não (o site lê os CSVs ao vivo) |
| Estilos, layout, cores, tamanhos | `src/style.css` | Sim |
| Lógica do site (navegação, renderização, títulos, festivais) | `src/app.js` | Sim |
| Estrutura da página (cabeçalho, nav, seções fixas) | `src/site.html` | Sim |
| Capa e contato | `src/cover.html`, `src/contact.html` | Sim |
| Termos técnicos traduzidos (ex.: Stereo, Spanish) | `src/terms.json` | Sim |
| Cor de destaque de cada filme | `src/accent.json` | Sim |

Gerar a página: `python3 build/build.py` (na raiz). Ele escreve `index.html`.
Depois de gerar, confira no navegador antes do commit quando a mudança for visual.

## Formato dos CSVs (`data/`)

- Primeira linha = cabeçalho com as chaves (`id`, `ordem`, `visivel`, `titulo_en`...). **Não há linha de rótulos.**
- Uma linha por registro. Mantenha a ordem das colunas.
- `visivel` usa `TRUE`/`FALSE`. `wip` e `destaque` (festivais) usam `SIM`/`NAO`.
- Para ocultar um filme: `visivel` = `FALSE`.
- Para um filme novo: adicione uma linha em `filmes.csv`, com o `id` no formato `titulo-do-filme` (minúsculas, hífens), e a imagem em `img/`.
- Festivais: o `filme_id` precisa existir em `filmes.csv`.
- Festivais com `visivel` = `FALSE` ficam ocultos no site. Hoje, a seleção "2ª Canarias Documental" de Jeña e Las Vegas Cuba está oculta, porque a data do festival ainda não é conhecida. **Sempre que alterar as seleções desses dois filmes, lembre a Ricardo que essa seleção continua oculta** e pergunte se já é hora de mostrá-la (`visivel` = `TRUE`). Festivais consecutivos com o mesmo nome e o mesmo filme são unidos num só item com vários prêmios.
- Tags: o `nome_en` de uma tag usada em festivais deve existir em `tags.csv`.
- Colunas em `_en`, `_pt`, `_es`: se a versão de um idioma ficar vazia, o site usa o inglês.

## Regras de design já combinadas

- Título de filme em **no máximo 2 linhas**; sem palavra viúva (sozinha na última linha).
  Artigo ou numeral inicial fica preso à palavra seguinte, e as duas últimas palavras ficam juntas.
  Título com vírgula quebra depois da vírgula. Regra implementada em `titleHTML` e `fitTitles` (src/app.js).
  Exceção: artigo ou numeral + uma palavra (ex.: The Bubble, 4 Minutes) fica em uma linha só.
- Linha da escola (`escola_*`): **caixa alta**, **uma linha só**, a fonte diminui se precisar.
- Botões de idioma: mesmo estilo das pílulas de e-mail da seção de contato.
- Imagem reduzida (ex.: Ballena) fica alinhada à direita.
- Barra superior de navegação oculta.
- Lista de festivais: o botão de recolher fica no fim da lista quando ela está aberta.
- O site não deve ser indexado: `<meta name="robots" content="noindex, nofollow">` precisa continuar no `src/site.html`.

## Cores (filmes e marca)

- Cada filme tem uma cor de destaque em `src/accent.json` (`id` do filme → `#hex`). Ela aparece no título, nos rótulos, nas tags, na faixa superior e nas caixas da cartela.
- **Filme novo:** adicione uma entrada em `accent.json`. Se a Ricardo sugerir um tom, a escolha do código hex exato é sua.
- **Cada filme tem uma cor diferente das outras**, a não ser que a Ricardo peça expressamente o contrário. Antes de adicionar, compare com as cores já usadas e confirme que não ficou parecida (ex.: vermelhos, laranjas e rosas próximos).
- A cor precisa funcionar nos dois temas. Sobre o fundo claro (`#efede8`), busque pelo menos 2,5:1 de contraste; sobre o escuro (`#0b0b0d`), pelo menos 6:1. Cores muito pálidas (amarelo-claro, rosa-claro) não passam no claro.
- A cor da marca (botões, links e seleções) é `--brand` / `--accent` em `src/style.css` (`#e43b3e`). Evite cores de filme muito próximas dela.

## Commits e verificação

- Mensagem de commit em português, no imperativo ou descrevendo a mudança, com a linha
  `Co-Authored-By` e `Claude-Session` quando o chat for de Claude.
- Antes de dar a mudança por pronta: rode o build, abra o site e confira o que mudou
  (títulos, idiomas, festivais e a versão mobile, se a mudança for visual).
- O GitHub Pages leva cerca de 1–2 minutos para publicar depois do push.

## O que não fazer

- Não reintroduzir a planilha do Google como fonte de dados.
- Não remover o `noindex`.
- Não editar `index.html` diretamente: ele é gerado por `build/build.py`.
