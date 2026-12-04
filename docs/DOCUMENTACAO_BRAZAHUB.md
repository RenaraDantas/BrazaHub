# Documentação técnica do BrazaHub

**Projeto de atividade extensionista · Engenharia de Software**  
**Autora · Renara Dantas**  
**Versão documentada · 1.0.0 · 4 de dezembro de 2026**

## Sumário

- [Contexto e objetivos](#contexto-e-objetivos)
- [Escopo e atores](#escopo-e-atores)
- [Requisitos](#requisitos)
- [Fluxos e casos de uso](#fluxos-e-casos-de-uso)
- [Arquitetura](#arquitetura)
- [Banco de dados](#banco-de-dados)
- [Regras de negócio](#regras-de-negócio)
- [Privacidade e acesso](#privacidade-e-acesso)
- [Execução e distribuição](#execução-e-distribuição)
- [Resultados esperados e evolução](#resultados-esperados-e-evolução)
- [Referências](#referências)

## Contexto e objetivos

Encontrar um serviço local em um país novo pode exigir consultas a grupos de mensagens, redes sociais e recomendações informais. Informações como cidade, área de atuação e portfólio ficam dispersas, o que torna mais difícil comparar opções e entrar em contato. Ao mesmo tempo, profissionais autônomos e pequenos negócios precisam divulgar seus trabalhos na região em que atuam.

O BrazaHub centraliza a descoberta de serviços em um catálogo em português voltado a brasileiros e portugueses no Reino Unido. O projeto aplica conhecimentos de desenvolvimento móvel, autenticação, banco de dados e interação com usuários a uma necessidade da comunidade.

**Objetivo geral.** Facilitar a busca de profissionais e a divulgação de pequenos negócios em um aplicativo de acesso aberto para visitantes.

**Objetivos específicos**

- Permitir a busca por cidade, região e área de atuação.
- Dar ao profissional autonomia para gerenciar seu anúncio e publicar um portfólio.
- Facilitar o contato por telefone ou e-mail e a consulta de localização conforme as informações publicadas.
- Mostrar ao profissional quantas instalações distintas do aplicativo abriram seu perfil público.

## Escopo e atores

| Ator | Ações |
| --- | --- |
| Visitante | Abre o catálogo sem conta, filtra anúncios, consulta perfis e galerias e usa os canais disponibilizados pelo profissional. |
| Profissional | Cadastra uma conta, entra na área profissional, edita o anúncio, gerencia fotos e visibilidade e acompanha o total de visitas. |

O catálogo cobre a descoberta e o contato inicial. A contratação é combinada diretamente entre as partes. Mensagens internas, pagamentos e avaliações estão fora do escopo atual. A busca regional foi implementada com mapeamento de localidades e códigos postais da Inglaterra. O público previsto é a comunidade brasileira e portuguesa no Reino Unido.

## Requisitos

### Funcionais

| ID | Requisito |
| --- | --- |
| RF01 | Listar os profissionais publicados quando o catálogo está sem filtros. |
| RF02 | Permitir busca por cidade ou região e por área de atuação, com opção para limpar os filtros. |
| RF03 | Abrir o perfil público ao tocar num resultado e apresentar a descrição dos serviços, a localização e os meios de contato publicados. |
| RF04 | Apresentar fotos numa grade de três colunas e permitir que o visitante amplie e navegue entre elas. |
| RF05 | Abrir a localização divulgada em uma consulta do Google Maps. |
| RF06 | Cadastrar profissionais com e-mail e senha depois da apresentação do aviso de privacidade. |
| RF07 | Permitir login, encerramento de sessão e edição dos dados do próprio perfil. |
| RF08 | Permitir o gerenciamento da logo, da galeria pública de até 12 fotos e da visibilidade de telefone, e-mail e endereço. |
| RF09 | Contabilizar uma visita por instalação e por perfil público e exibir o total ao profissional. |
| RF10 | Permitir solicitar e validar um código por e-mail para redefinir a senha quando o envio transacional estiver configurado. |

### Não funcionais

| ID | Requisito |
| --- | --- |
| RNF01 | Apresentar a interface em português e adaptar o conteúdo às dimensões da tela com áreas seguras e rolagem onde necessário. |
| RNF02 | Exigir sessão para operações de edição e restringir os dados privados ao titular do perfil. |
| RNF03 | Usar a chave publicável do Supabase no app e aplicar as permissões no banco e no Storage. |
| RNF04 | Disponibilizar uma versão Android para instalação por APK e manter uma base de código compartilhada para Android e iOS. |
| RNF05 | Informar estados de carregamento, ausência de resultados e falhas de conexão nos fluxos principais. |

## Fluxos e casos de uso

### Navegação

```mermaid
flowchart TD
    Inicio["Início"]
    Catalogo["Buscar serviços"]
    Publico["Perfil público"]
    Cadastro["Anunciar serviço"]
    Login["Acesso profissional"]
    Perfil["Área profissional"]
    Editar["Editar perfil"]
    Recuperar["Recuperar senha"]

    Inicio --> Catalogo --> Publico
    Inicio --> Cadastro
    Inicio --> Login
    Cadastro --> Perfil
    Login --> Perfil --> Editar
    Login --> Recuperar
```

As boas-vindas são exibidas na primeira execução. A tela **Buscar serviços** volta para o início pelo botão da tela. O perfil público retorna à busca pelo histórico de navegação. Na área profissional autenticada, o botão físico de voltar do Android direciona ao início.

| Caso | Entrada e fluxo principal | Resultado ou alternativa |
| --- | --- | --- |
| UC01 · Encontrar serviço | O visitante abre **Buscar serviços**, consulta os cartões e pode combinar localização e categoria. | Sem filtros, a lista apresenta os anúncios publicados. Sem correspondências, o app informa que a pesquisa não encontrou profissionais. |
| UC02 · Consultar perfil | O visitante toca em um cartão. O app consulta os serviços, a localização, a galeria e os contatos disponíveis. | É possível ampliar as fotos, abrir o mapa e usar os contatos publicados. |
| UC03 · Cadastrar profissional | O profissional informa nome, telefone, endereço, categoria, e-mail e senha. Pode adicionar logo e fotos. Ao escolher **Criar conta**, lê o aviso de privacidade e confirma. | Com a confirmação de e-mail desativada, o cadastro válido abre a área profissional. Cancelar o aviso retorna ao início. |
| UC04 · Atualizar anúncio | O profissional entra, abre **Editar perfil**, atualiza os dados e salva. | O catálogo reflete as informações públicas, incluindo a galeria e as preferências de contato. |
| UC05 · Redefinir senha | O profissional solicita um código em **Esqueci minha senha**, informa o código e escolhe uma nova senha. | O fluxo depende da entrega do código pelo serviço de e-mail configurado no Supabase. |

| Tela ou rota | Responsabilidade |
| --- | --- |
| `/` | Boas-vindas na primeira execução e acesso às ações iniciais. |
| `/buscarServicos` | Filtros de pesquisa e cartões de resultado. |
| `/servicos` | Entrada alternativa para o componente de catálogo. |
| `/profissional/[id]` | Perfil público, galeria, localização e contatos. |
| `/cadastroProf` | Formulário de cadastro e aviso de privacidade. |
| `/login` | Acesso profissional por e-mail e senha. |
| `/novaSenha` | Solicitação, verificação do código e troca de senha. |
| `/(tabsProf)/perfilProf` | Área autenticada, dados do próprio anúncio e indicador de visitas. |
| `/(tabsProf)/editarPerfilProf` | Edição de dados, imagens e visibilidade. |

`(tabsProf)` identifica um grupo de rotas no código do Expo Router.

## Arquitetura

| Camada | Implementação |
| --- | --- |
| Aplicativo | React Native 0.88, React 19, TypeScript e Expo SDK 58. O Expo Router resolve as telas de acordo com a estrutura de `src/app`. |
| Interface | Componentes reutilizáveis de catálogo, campos, botões, visualização de imagens e aviso de privacidade. Identidade visual em verde `#17463B` e creme `#FFF8ED`. |
| Serviços no app | `supabase.ts` inicializa o cliente. `midiaPerfil.ts` trata imagens. `visitasPerfil.ts` registra visitas junto ao banco. |
| Backend | Supabase Auth gerencia contas e sessões. O PostgreSQL mantém os registros e a projeção pública do catálogo. O Storage mantém as imagens do perfil. |
| Persistência no aparelho | AsyncStorage guarda a sessão no aplicativo nativo, o estado de boas-vindas, o identificador de instalação e dados temporários de mídia. |
| Integração externa | O Google Maps recebe uma consulta quando o visitante toca na localização divulgada. |
| Distribuição | As configurações do Expo ficam em `app.json`. O EAS Build gera o APK para instalação no Android. |

```mermaid
flowchart TD
    App["Aplicativo BrazaHub"]
    Local["AsyncStorage"]
    Supabase["Supabase"]
    Auth["Auth"]
    DB["PostgreSQL"]
    Storage["Storage"]
    Maps["Google Maps"]

    App --> Local
    App --> Supabase
    App --> Maps
    Supabase --> Auth
    Supabase --> DB
    Supabase --> Storage
```

## Banco de dados

O perfil administrativo e o anúncio público são registros distintos. O catálogo usa o mesmo identificador de profissional e recebe os campos necessários à consulta por visitantes. Essa estrutura permite disponibilizar a cidade e as informações autorizadas enquanto o cadastro completo é acessado pelo titular.

```mermaid
erDiagram
    CONTA_AUTH ||--o| PROFISSIONAL : vincula
    PROFISSIONAL ||--o| CATALOGO_PUBLICO : projeta
    PROFISSIONAL ||--o{ DISPOSITIVO_POR_PERFIL : recebe
```

| Objeto | Papel |
| --- | --- |
| `auth.users` | Identidade profissional e dados de autenticação administrados pelo Supabase Auth. |
| `public.profissionais` | Cadastro do titular, serviços, dados de localização, preferências de contato, versão e registro de leitura do aviso e total de instalações visitantes. |
| `public.catalogo_profissionais` | Projeção pública com nome do anúncio, categoria, descrição, cidade, referência regional e campos de contato liberados. |
| `brazahub_private.dispositivos_por_perfil` | Registros de deduplicação por profissional e hash da instalação, com unicidade nessa combinação. |
| `brazahub_private.limites_visitas` | Registros temporários para limitar a frequência de contabilização. |
| Bucket `brazahub-perfil` | Logo e fotos, organizadas por profissional, com acesso controlado por regras do Storage. |

As migrações versionadas documentam quatro mudanças da base existente.

| Migração | Mudança |
| --- | --- |
| `20261203121444_galeria_publica_ao_adicionar_fotos.sql` | Autoriza a leitura de novas fotos da galeria pública de profissionais no catálogo. |
| `20261203121809_visibilidade_dos_contatos_do_perfil.sql` | Aplica preferências de publicação aos campos de contato e endereço do catálogo. |
| `20261203125738_visitas_ao_perfil_profissional.sql` | Introduz o registro de visitas ao perfil. |
| `20261203140659_visitas_unicas_por_instalacao.sql` | Substitui a contagem exibida pela métrica de instalações distintas e adiciona deduplicação no banco. |

Para preparar um novo projeto Supabase, é preciso obter a estrutura inicial usada no projeto original, incluindo tabelas, funções e gatilhos que criam e sincronizam os perfis, políticas de acesso e configuração do bucket. As quatro migrações do repositório podem ser aplicadas em ordem depois dessa base. Para um ambiente já provisionado, confira as migrações aplicadas antes de executar qualquer alteração. [Migrações no repositório](../supabase/migrations)

## Regras de negócio

### Busca por localização

O catálogo carrega os anúncios publicados, ordenados por nome, e aplica os filtros na interface. O profissional informa cidade e código postal no cadastro. A região é inferida pelo mapeamento interno da cidade, com apoio do prefixo postal e da zona pública quando necessário. Por exemplo, Horley é associada a South East. A pesquisa aceita termos de cidade ou região e pode ser combinada com a categoria. **Limpar filtros** restaura a consulta abrangente.

### Galeria e localização pública

Cada anúncio pode exibir até 12 imagens de trabalhos. As mídias são tratadas como JPEG e o serviço de envio impõe o limite de 5 MB por imagem. Fotos novas adicionadas à galeria ficam públicas com o anúncio. A galeria apresenta miniaturas em três colunas, com visualização ampliada e navegação entre fotos. Arquivos antigos obedecem às regras de visibilidade que se aplicam a eles.

O perfil mostra a cidade. Quando o endereço completo é publicado, ele é usado no link do Google Maps. Com o endereço oculto, o link usa a cidade exibida.

### Visitas únicas

O app obtém um identificador assinado na primeira consulta que registra uma visita e o guarda no AsyncStorage. Quando um perfil público é aberto, a função `registrar_visita_unica` recebe o perfil e o identificador da instalação. O banco valida a solicitação e registra a combinação por meio de um hash. Uma nova combinação incrementa `total_dispositivos`. Consultas repetidas da mesma instalação ao mesmo perfil preservam o total.

```mermaid
sequenceDiagram
    actor Visitante
    participant App as Aplicativo
    participant DB as Supabase
    Visitante->>App: Abre o perfil público
    App->>DB: Consulta o anúncio
    DB-->>App: Retorna o perfil publicado
    App->>DB: Registra visita da instalação
    alt Primeira visita registrada para o perfil
        DB->>DB: Registra o hash e incrementa o total
    else Instalação já contabilizada
        DB->>DB: Mantém o total
    end
```

A métrica representa instalações distintas. Reinstalar o app ou apagar os dados locais pode gerar um identificador novo. O indicador profissional usa a métrica nova. As visitas registradas no modelo anterior permanecem no campo histórico.

## Privacidade e acesso

| Informação | Apresentação ao visitante |
| --- | --- |
| Nome comercial, categoria, descrição e cidade | Visíveis no anúncio publicado. |
| Logo e novas fotos de trabalhos | Visíveis no perfil público quando adicionadas. |
| Telefone e e-mail | Visíveis de acordo com as opções de publicação do profissional. |
| Rua e código postal completo | Disponíveis quando o profissional libera o endereço. |
| Senha, sessão e identificador de visitas | Usados para autenticação ou funcionamento da aplicação. |

O aviso de privacidade aparece após selecionar **Criar conta**, antes do envio do cadastro. O app registra a versão do aviso lido. O Supabase Auth administra a autenticação e as políticas do banco e do Storage controlam o acesso aos dados. A leitura pública parte do catálogo e o profissional autenticado gerencia seu cadastro. O bucket usa regras de leitura por arquivo e URLs assinadas para carregar imagens.

Os modelos de e-mail para confirmação de cadastro e recuperação de senha estão em [supabase/email](../supabase/email).

## Execução e distribuição

### Ambiente local

O [README](../README.md#executar-localmente) contém o passo a passo para instalar as dependências, criar o `.env` de desenvolvimento e iniciar o Expo. O projeto precisa de um Supabase provisionado para exibir o catálogo e permitir acesso profissional.

### Build Android

Se a cópia local ainda estiver sem `eas.json`, execute `npx eas-cli@latest build:configure` e vincule-a ao projeto EAS existente. No `app.json`, confira o identificador `android.package` usado no APK atual para que o Android reconheça a instalação seguinte como atualização. Use o mesmo projeto EAS e a mesma assinatura ao gerar novas versões da mesma aplicação.

Em `eas.json`, confirme que `build.preview` aponta para o ambiente que contém as variáveis públicas do Supabase e gera APK. Exemplo do perfil.

```json
{
  "build": {
    "preview": {
      "environment": "preview",
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

No ambiente `preview` do projeto EAS, configure `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com os valores usados pelo BrazaHub. Então execute:

```bash
npx eas-cli@latest build --platform android --profile preview
```

Quando o build terminar, abra o link do EAS no aparelho Android, instale o APK e verifique **Buscar serviços** e **Acesso profissional**. Se a tela mencionar que a conexão do Supabase precisa ser configurada, confira os nomes e o ambiente das variáveis e gere outro APK. O aplicativo incorpora esses valores durante a compilação. [Builds do BrazaHub](https://expo.dev/accounts/renara/projects/brazaHub) · [Guia de APK do Expo](https://docs.expo.dev/build-reference/apk/) · [Variáveis de ambiente do EAS](https://docs.expo.dev/eas/environment-variables/usage/)

## Resultados esperados e evolução

O benefício esperado para a comunidade é encurtar o caminho entre a pessoa que procura um serviço e o profissional que o oferece. Para quem está chegando ao Reino Unido, a consulta em português pode facilitar o acesso a indicações locais. Para os profissionais, um anúncio com área de atuação, região, formas de contato e portfólio oferece um ponto de divulgação acessível a qualquer visitante.

A cobertura regional, a experiência de busca e a facilidade de contato são critérios para avaliar o projeto com os participantes. O contador de visitas mostra o alcance de cada perfil por instalação do aplicativo.

## Referências

- [Repositório público do BrazaHub](https://github.com/RenaraDantas/BrazaHub)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- [EAS Build para APK Android](https://docs.expo.dev/build-reference/apk/)
- [Variáveis de ambiente no EAS](https://docs.expo.dev/eas/environment-variables/usage/)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Políticas de acesso do Supabase Storage](https://supabase.com/docs/guides/storage/security/access-control)
- [URLs do Google Maps](https://developers.google.com/maps/documentation/urls/get-started)
