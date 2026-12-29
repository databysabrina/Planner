# Meu Planner — como publicar e instalar no Android

> **Já publicou a versão anterior?** Pule para "Atualizações", no fim deste arquivo.

Tempo total: uns 10 minutos. Faça os passos 1 a 3 no computador e o passo 4 no celular.

## 1. Criar o repositório no GitHub
1. Entre em https://github.com e clique em **New** (ou no **+** no canto superior → *New repository*).
2. Em **Repository name**, escreva `planner`.
3. Deixe marcado **Public**. O GitHub Pages gratuito exige isso. Só o código fica público; **seus registros ficam no seu aparelho** (e na sua nuvem, se você entrar com a conta em Ajustes) e nunca vão para o GitHub.
4. Clique em **Create repository**.

## 2. Enviar os arquivos
1. Descompacte o arquivo `planner.zip` no computador.
2. Na página do repositório recém-criado, clique no link **uploading an existing file**.
3. Abra a pasta descompactada, selecione **tudo o que está dentro dela** (`index.html`, `sw.js`, `manifest.webmanifest`, `LEIA-ME.md` e as pastas `css`, `js`, `dados` e `icons`) e arraste para a página do GitHub.
   - Arraste o **conteúdo** da pasta, não a pasta `planner` inteira. O `index.html` precisa ficar na raiz do repositório.
4. Espere terminar o envio e clique em **Commit changes**.

## 3. Ligar o GitHub Pages
1. No repositório, vá em **Settings** → **Pages** (menu da esquerda).
2. Em **Source**, escolha **Deploy from a branch**.
3. Em **Branch**, escolha `main` e a pasta `/ (root)`. Clique em **Save**.
4. Espere 1 ou 2 minutos e recarregue a página. Vai aparecer o endereço do app, algo como:
   `https://SEU-USUARIO.github.io/planner/`

## 4. Instalar no celular (Android)
1. Abra esse endereço no **Chrome** do celular.
2. Toque no menu **⋮** (canto superior direito) → **Instalar app** (em alguns aparelhos aparece **Adicionar à tela inicial** → **Instalar**).
3. Pronto: o ícone do Planner aparece na tela inicial e abre em tela cheia, como um app.

> Use sempre o ícone da tela inicial. Os dados ficam guardados dentro do Chrome deste celular.
> Não limpe os "dados do site" do Chrome para esse endereço, porque isso apaga as tarefas.

## Backup (importante)
- Na aba **Hoje**, toque na engrenagem → **Baixar backup agora**. Guarde o arquivo `.json` no Google Drive ou envie para o seu e-mail.
- Para recuperar (celular novo, por exemplo): instale o app e use **Restaurar de um backup**.
- O app avisa na aba Hoje quando faz mais de 14 dias desde o último backup.

## Atualizações
Quem envia os arquivos novos ao repositório só precisa esperar 1 ou 2 minutos. No celular:
1. **Antes de atualizar**, baixe um backup em **Hoje → engrenagem → Baixar backup agora**.
2. Abra o app com internet, feche e abra de novo. Seus registros não são apagados.
3. Em **Hoje → engrenagem**, o rodapé mostra a versão (agora **2.2**).

Para enviar arquivos pelo site do GitHub: **Add file** → **Upload files**, arraste o conteúdo da pasta e clique em **Commit changes**.

## O que há na versão 2.2
- **Aparência:** tema noturno, com opção de claro ou de seguir o sol, em **Ajustes**. A paisagem de Hoje passa por amanhecer, dia, pôr do sol e noite.
- **Hoje interativo:** hábitos que florescem, copo de água, árvore que cresce, respiração guiada, sono, equilíbrio, constância, metas, mural de sonhos e uma estante com livros que abrem. Em **Ajustes** você escolhe o que aparece.
- **Adicionar escrevendo:** "dentista quinta 15h" vira evento; sem hora, vira tarefa.
- **Agenda:** na visão Semana, segure um evento e arraste para mudar o dia ou a hora.
- **Menu no celular:** o botão **Menu**, na barra de baixo, abre todas as abas.
- **Concursos:** caderno de estudo do Banrisul (conceitos, questões comentadas, simulados, tira-dúvidas, mapas mentais, anotações e materiais), busca por concursos novos, ficha, edital em tópicos, fichas de erros, placar e cronômetro.
- **Escola:** turmas, grade horária, planos, registro das aulas, entregas, chamada, observações, banco de atividades e calendário do bimestre.
- **Cadernos:** a estante que leva a Cursos, Biblioteca, Bolso, Vida, Finanças e ao índice do papel.

A busca por concursos abre pesquisas prontas em outros sites. Ela não avisa sozinha quando sai um edital.

## Trazer o progresso do Banrisul
Abra **Concursos → Banrisul, Escriturário** e, no fim do Painel, toque em **Importar progresso**. Importar de novo não duplica nem apaga nada.

## Trazer a biblioteca
1. Guarde no aparelho o arquivo de importação que você recebeu. **Não envie esse arquivo para o GitHub**, porque o repositório é público.
2. No app, abra **Cadernos → Leituras → Biblioteca → Importar** e escolha o arquivo.
3. Importar de novo não duplica os livros nem apaga o que você marcou.

## Privacidade
- Com a conta ligada em Ajustes, os registros novos também vão para a sua nuvem. Para estudantes, prefira o primeiro nome ou o número da chamada.
- Nunca coloque backups ou arquivos de importação neste repositório.
