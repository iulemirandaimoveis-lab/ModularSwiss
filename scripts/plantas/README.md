# Extração de plantas de loteamento (PDF do AutoCAD → JSON do site)

Usado para gerar `public/data/alto-bellevue-lotes.json` a partir da prancha 07 (planta de parcelamento).
Requer Python 3 com `pypdf` e `shapely`.

1. **Descompactar o conteúdo da página** do PDF (pypdf ou `qpdf --qdf`) em um arquivo texto.
2. `1_parse_pdf.py conteudo.txt geo.pkl`: interpreta o fluxo de conteúdo por camada (OCG) e extrai os traços, as transformações `cm` e os textos.
   No CAD do Alto Bellevue, as camadas usadas são `REGIAO_LOTES`, `DB2 LOTES`, `DB2 QUADRAS`, `NUMERO_DOS_LOTES`, `AREA_DOS_LOTES` e `IDENT_DAS_QUADRAS`.
3. `EXT=5 python 2_poligonos.py geo.pkl poly5.pkl` e `EXT=60 ... poly60.pkl`: poligoniza as divisas.
   As linhas são prolongadas `EXT` unidades para fechar divisas interrompidas no CAD.
4. `3_gerar_json_alto_bellevue.py saida.json`:
   - atribui número e quadra a cada polígono;
   - calibra a escala pelas áreas cotadas (mediana de 260 lotes);
   - divide faces sem divisa na proporção das áreas cotadas;
   - marca `traced=0` onde a divisa foi estimada ou a área diverge mais de 3%.

## Conferência obrigatória (feita para o Alto Bellevue)

- Número de lotes igual ao do quadro de áreas (383).
- Soma das áreas igual à área de lotes declarada (−0,1%).
- Numeração contínua em cada quadra. Esse ponto é coberto por `src/lib/__tests__/lots.test.ts`.
- Comparação visual com a prancha.

Cada loteamento novo tem um CAD diferente: os nomes de camada e a calibração precisam ser revistos a cada planta.
