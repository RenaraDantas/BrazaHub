# BrazaHub

O BrazaHub é um aplicativo móvel que ajuda brasileiros e portugueses no Reino Unido a encontrar profissionais e serviços perto de onde vivem. A consulta ao catálogo é aberta. Profissionais criam uma conta para anunciar seus serviços, publicar fotos de trabalhos e escolher quais dados de contato desejam compartilhar.

O projeto integra uma atividade extensionista de Engenharia de Software.

[Documentação técnica do BrazaHub](docs/DOCUMENTACAO_BRAZAHUB.md)

## Funcionalidades

| Visitante | Profissional |
| --- | --- |
| Consultar o catálogo sem criar conta | Criar conta com e-mail e senha e gerenciar o anúncio |
| Buscar por cidade, região ou categoria | Adicionar logo e até 12 fotos de trabalhos |
| Abrir o perfil público, ler a descrição e ampliar fotos | Escolher a visibilidade do telefone, e-mail e endereço |
| Usar os contatos publicados e abrir a localização no Google Maps | Acompanhar o total de instalações que visitaram o perfil |

A região é inferida a partir da cidade e dos dados de localização do anúncio. O formulário de cadastro pede a cidade e o código postal. A pesquisa por região fica na tela **Buscar serviços**.

## Tecnologias

React Native, React e TypeScript, com Expo SDK 58 e Expo Router. O Supabase fornece autenticação, banco PostgreSQL e armazenamento de imagens. O AsyncStorage guarda dados locais da instalação. O EAS Build gera a versão Android instalável.

## Executar localmente

1. Clone o repositório e instale as dependências.

   ```bash
   git clone https://github.com/RenaraDantas/BrazaHub.git
   cd BrazaHub
   npm ci
   ```

2. Crie um arquivo `.env` na raiz e substitua os valores de exemplo pela URL e pela chave **publicável** de um projeto Supabase configurado para o BrazaHub.

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_SUBSTITUA
   ```

   Mantenha o `.env` fora do Git. O prefixo `EXPO_PUBLIC_` torna o valor acessível no aplicativo compilado. Use a chave publicável no app e reserve as chaves administrativas para serviços de backend.

3. Inicie o Expo e abra o aplicativo no ambiente Android de desenvolvimento.

   ```bash
   npx expo start
   ```

As migrações em `supabase/migrations/` são incrementais e dependem da estrutura inicial do projeto Supabase. Para conectar um ambiente novo, consulte a seção [Banco de dados](docs/DOCUMENTACAO_BRAZAHUB.md#banco-de-dados).

## Gerar o APK

Use um perfil EAS com ambiente `preview` e saída APK. Cadastre nesse ambiente as duas variáveis públicas do Supabase antes de gerar o instalador. O [guia de build](docs/DOCUMENTACAO_BRAZAHUB.md#build-android) traz o exemplo de configuração.

```bash
npx eas-cli@latest build --platform android --profile preview
```

Quando o build terminar, o EAS disponibiliza o instalador na página do projeto. [Builds do BrazaHub no Expo](https://expo.dev/accounts/renara/projects/brazaHub)

## Estrutura do repositório

| Pasta | Conteúdo |
| --- | --- |
| [src/app](src/app) | Telas e rotas |
| [src/components](src/components) | Componentes de interface, catálogo e visualizador de imagens |
| [src/services](src/services) | Conexão com o Supabase, mídia e contagem de visitas |
| [src/utils](src/utils) | Filtros regionais e conteúdo do aviso de privacidade |
| [supabase/migrations](supabase/migrations) | Evolução da galeria, visibilidade e visitas |
| [supabase/email](supabase/email) | Modelos de e-mail para cadastro e recuperação de senha |

O arquivo [LICENSE](LICENSE) acompanha o repositório.
