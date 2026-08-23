# ☕ Cardápio Digital & Sistema de Autoatendimento da Cafeteria
> **Projeto Acadêmico & Estudo de Caso de Engenharia de Software e UX no Varejo**  
> *Solução aberta, autônoma e sem dependências externas para digitalização de cardápios e pedidos.*

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Status: Open Source](https://img.shields.io/badge/Status-Open%20Source-blue.svg)](LICENSE)
[![Stack: Vanilla JS](https://img.shields.io/badge/Stack-HTML5%20%7C%20CSS3%20%7C%20JS%20Vanilla-orange.svg)](#-arquitetura--engenharia-de-software)
[![Backend: LocalStorage](https://img.shields.io/badge/Storage-LocalStorage%20(Offline--First)-purple.svg)](#-arquitetura--engenharia-de-software)

---

## 🎯 Contexto e Objetivo Acadêmico

Este projeto foi desenvolvido como um **estudo de caso prático de transformação digital no varejo alimentício**, tendo como cenário de aplicação a **Cafeteria dos Supermercados Mendonça (Unidade Planejada)**.

### 📌 O Desafio
Em horários de pico e no intervalo do almoço, cafeterias integradas a supermercados enfrentam gargalos como:
- Filas no balcão apenas para consulta de preços e opções.
- Dificuldade dos clientes em visualizar ingredientes e alertas de **alérgenos alimentares**.
- Necessidade de agilizar a anotação dos pedidos sem custos elevados de hardware ou terminais dedicados.

### 💡 A Solução Proposta
Uma aplicação web **100% autônoma, responsiva e de baixo acoplamento** que não exige que o cliente baixe aplicativos nem realize cadastros demorados:
1. **Acesso Instantâneo por QR Code na Mesa**: O cliente senta à mesa, aponta a câmera do celular e acessa o cardápio já contextualizado com a numeração da sua mesa (`?mesa=03`).
2. **Comanda Virtual Assistida**: O cliente seleciona seus itens e gera uma tela de **alto contraste e letras grandes** ("Mostrar para Atendente"), agilizando a digitação e conferência no balcão.
3. **Painel de Gestão Completo (Admin)**: Permite ao gestor alterar preços em lote, gerenciar ofertas, cadastrar produtos e imprimir plaquinhas de mesa com QR Code.

---

## 🚀 Como Executar o Projeto

Como o sistema foi concebido em **HTML5, CSS3 e JavaScript Vanilla** com persistência em `localStorage`, **não há necessidade de instalar frameworks, Node.js ou bancos de dados externos**.

### 💻 1. Execução no Computador
- **Cardápio do Cliente**: Dê um duplo clique no arquivo [`index.html`](index.html).
- **Painel Administrativo**: Dê um duplo clique no arquivo [`admin.html`](admin.html) ou clique em **"Gerência"** no topo do cardápio.
  - **Usuário Padrão**: `admin`
  - **Senha Padrão**: `admin123`

---

### 📱 2. Como Visualizar e Testar no Celular (Rede Local Wi-Fi)

1. Abra o terminal na pasta do projeto e inicie um servidor HTTP simples com Python:
   ```bash
   python -m http.server 8080
   ```
   *(Ou com Node.js: `npx serve`)*

2. Conecte o seu celular na **mesma rede Wi-Fi** do computador.

3. Descubra o IP local do seu computador (`ipconfig` no Windows ou `ifconfig` no Linux/Mac).  
   *Exemplo:* `192.168.0.58`

4. No navegador do celular (Chrome, Safari, etc.), acesse:
   ```text
   http://192.168.0.58:8080
   ```
   *(Para testar a experiência com mesa identificada: `http://192.168.0.58:8080/index.html?mesa=03`)*

---

### 🌐 3. Hospedagem Gratuita na Web (Para Apresentações Online)
O projeto pode ser publicado gratuitamente em poucos segundos:
- **GitHub Pages**: Basta subir o repositório no GitHub e ativar o *Pages* nas configurações da branch `main`.
- **Vercel / Netlify**: Arraste e solte a pasta do projeto diretamente no painel.

---

## 🏗️ Arquitetura & Engenharia de Software

O projeto segue princípios de **Clean Code**, separação de responsabilidades e reatividade baseada em eventos do navegador (`CustomEvents`), operando em modelo *Offline-First*.

```text
SMendonça/
├── index.html              # Interface do Cliente (Cardápio Digital Responsivo)
├── admin.html              # Interface de Gestão & Administração
├── LICENSE                 # Licença de Código Aberto (MIT)
├── README.md               # Documentação Acadêmica e Técnica do Projeto
├── css/
│   ├── style.css           # Design System principal, variáveis CSS, componentes e animações
│   └── admin.css           # Estilos dedicados ao Painel de Gestão e layout de impressão
├── js/
│   ├── db.js               # Camada de Dados (MendoncaDB): CRUD, LocalStorage e eventos
│   ├── mock-data.js        # Catálogo inicial de fábrica e configurações padrão
│   ├── app.js              # Controlador da interface do cliente e interações
│   ├── admin.js            # Controlador do painel administrativo e impressão
│   └── qrcode.min.js       # Biblioteca aberta para geração dinâmica de QR Codes
└── assets/
    ├── logo.png            # Logotipo da rede
    ├── banner-cafeteria.jpg# Imagem de destaque do banner
    └── products/           # Acervo de fotografias reais dos produtos
```

### 🔄 Fluxo de Dados e Camadas

```mermaid
flowchart TD
    subgraph Cliente [Interface do Cliente - index.html]
        A[Visualização do Cardápio] --> B[Busca & Filtros de Alérgenos]
        B --> C[Comanda Virtual / Minha Seleção]
        C --> D[Tela para Atendente - Alto Contraste]
    end

    subgraph Armazenamento [Camada de Persistência - db.js]
        LS[(LocalStorage do Navegador)]
        MDB[MendoncaDB API]
        EV[mendonca_data_updated / Event Dispatcher]
        LS <--> MDB
        MDB --> EV
    end

    subgraph Administracao [Painel Admin - admin.html]
        ADM[Login Seguro: admin / admin123] --> P1[Gestão de Produtos CRUD]
        ADM --> P2[Ajuste Rápido de Preços em Lote]
        ADM --> P3[Gerador de Plaquinhas QR Code]
        ADM --> P4[Configurações de Loja e Backup JSON]
    end

    Cliente <--> MDB
    Administracao <--> MDB
    EV -. Notifica Atualizações .-> Cliente
    EV -. Notifica Atualizações .-> Administracao
```

---

## ✨ Funcionalidades Detalhadas

### 📱 1. Cardápio do Cliente (`index.html`)
* **Identificação Dinâmica de Mesa**: Leitura automática do parâmetro `?mesa=XX` na URL e destaque visual na interface.
* **Vitrine de Ofertas do Dia**: Carrossel horizontal responsivo destacando promoções com contadores visuais.
* **Mecanismo de Busca em Tempo Real**: Filtra instantaneamente por título, descrição, categoria ou ingredientes com botão de limpeza rápida.
* **Filtros por Categoria**: Navegação por pílulas (*Cafés & Especiais, Salgados da Estufa, Lanches na Chapa, Almoço, Doces, Sucos*).
* **Ficha Técnica & Quadro de Alérgenos**: Modal informativo detalhando ingredientes, modo de preparo e alertas (ex: *Contém Glúten, Contém Lactose, Sem Glúten, Vegano*).
* **Comanda Virtual / Minha Seleção**: Soma automática dos itens selecionados com visualizador de resumo em alto contraste para leitura da atendente no balcão.
* **Utilitário de Wi-Fi e Cópia Universal**: Botão de cópia da senha do Wi-Fi e compartilhamento de link com fallback universal (funciona perfeitamente em celulares mesmo sem HTTPS).

### ⚙️ 2. Painel de Gestão & Administração (`admin.html`)
* **Autenticação Segura**: Acesso controlado por usuário e senha com botão para alternar visualização de senha e controle de sessão (`sessionStorage`).
* **CRUD de Produtos**: Criação, edição, exclusão e alteração de status (*Disponível, Esgotado, Sazonal*) com suporte a fotos locais e URLs.
* **Tabela de Ajuste Rápido de Preços**: Edição em lote dos preços regulares e promocionais em poucos segundos.
* **Gestor de Ofertas**: Ativação ou desativação de itens no carrossel de promoções com 1 clique.
* **Gerador de Plaquinhas QR Code para Mesas**:
  * Geração instantânea de plaquinhas para 20+ mesas.
  * Layout diagramado e otimizado para impressão direta em folha A4 com guias de corte para displays acrílicos.
* **Configurações da Unidade & TI**: Edição do nome da loja, horários, dados de Wi-Fi e alteração de credenciais do administrador.
* **Backup & Restauração**: Exportação e importação do catálogo completo em arquivo `.json` e botão de restauração para o padrão de fábrica.

---

## 🎬 Roteiro de Demonstração para Apresentação Acadêmica

Para realizar uma apresentação ao vivo (banca de TCC, feira de projetos ou seminário), sugerimos o seguinte roteiro prático de **3 minutos**:

| Etapa | Ação na Apresentação | Destaque / Conceito Explicado |
| :---: | :--- | :--- |
| **1** | Abrir `index.html?mesa=04` | Demonstrar como o cliente entra direto na mesa 04 via QR Code sem baixar app. |
| **2** | Digitar *"sem lactose"* ou *"café"* na busca | Mostrar a busca instantânea em tempo real e a navegação fluida. |
| **3** | Clicar em um produto e abrir o Modal | Exibir a ficha técnica e a importância dos alertas de alérgenos para conformidade alimentar. |
| **4** | Adicionar 2 itens e clicar na comanda | Abrir a tela **"Mostrar para Atendente"** em alto contraste, eliminando papel e caneta no balcão. |
| **5** | Abrir o Painel Admin (`admin.html`) | Efetuar login (`admin` / `admin123`) e mostrar o dashboard com métricas da loja. |
| **6** | Alterar um preço na "Alteração Rápida" | Alterar o valor de um item, voltar à aba do cliente e mostrar a reatividade em tempo real. |
| **7** | Abrir o Gerador de QR Code | Demonstrar a aba de plaquinhas prontas para impressão e recorte para as mesas físicas. |

---

## 🎨 Identidade Visual (Design System)

| Elemento | Código HEX | Aplicação |
| :--- | :--- | :--- |
| **Vermelho Mendonça** | `#D32027` | Botões de ação, destaques, badges e identidade de marca |
| **Vermelho Escuro** | `#B71C1C` | Efeitos de hover e estados ativos |
| **Grafite Principal** | `#1E2024` | Tipografia de títulos e botões escuros |
| **Cinza de Apoio** | `#64748B` | Textos secundários, ícones e bordas sutis |
| **Verde Sucesso** | `#10B981` | Itens disponíveis, comanda e confirmação de cópia |
| **Âmbar / Alerta** | `#E67E22` | Alérgenos alimentares e itens esgotados |
| **Fundo da Interface** | `#F8FAFC` | Superfície de fundo com alto contraste |

---

## 📄 Licença e Uso Acadêmico

Este projeto está sob a licença **MIT** — sinta-se livre para utilizar, estudar, modificar e apresentar este trabalho em contextos educacionais e acadêmicos.

Consulte o arquivo [`LICENSE`](LICENSE) para mais detalhes.

---
*Desenvolvido com fins acadêmicos e demonstrativos • Estudo de Caso Cafeteria Supermercados Mendonça*
