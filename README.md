# Cloudflare Worker - Email to R2

Worker da Cloudflare que recebe e-mails e os salva automaticamente no R2 (object storage).

## Funcionalidades

- Recebe e-mails através do Email Routing da Cloudflare
- Salva o conteúdo completo do e-mail no formato `.eml` no R2
- Extrai e salva metadados (remetente, destinatário, assunto, etc.) em arquivos JSON separados
- Organiza os arquivos por data e ID único

## Estrutura de Arquivos no R2

```
emails/
  ├── 2025-01-15T10-30-45-123Z_abc123.eml
  ├── 2025-01-15T11-20-30-456Z_def456.eml
  └── ...

metadata/
  ├── 2025-01-15T10-30-45-123Z_abc123.json
  ├── 2025-01-15T11-20-30-456Z_def456.json
  └── ...
```

## Pré-requisitos

1. Conta Cloudflare com Workers habilitado
2. Email Routing configurado no seu domínio
3. R2 Bucket criado

## Configuração

### 1. Instalar dependências

```bash
npm install
```

### 2. Criar R2 Bucket

```bash
# Criar bucket de produção
npx wrangler r2 bucket create emails

# Criar bucket de preview/desenvolvimento
npx wrangler r2 bucket create emails-preview
```

### 3. Configurar wrangler.toml

O arquivo `wrangler.toml` já está configurado. Ajuste se necessário:

```toml
name = "mail-to-file"
main = "src/index.js"
compatibility_date = "2024-01-01"

[[r2_buckets]]
binding = "EMAIL_BUCKET"
bucket_name = "emails"
preview_bucket_name = "emails-preview"
```

### 4. Deploy do Worker

```bash
npm run deploy
```

### 5. Configurar Email Routing

Você precisa configurar uma rota de email para o worker. Existem duas formas:

#### Opção A: Via Dashboard da Cloudflare

1. Acesse o dashboard da Cloudflare
2. Vá em **Email** > **Email Routing** > **Routing Rules**
3. Crie uma nova regra apontando para o worker `mail-to-file`

#### Opção B: Via CLI

```bash
# Criar rota para um endereço específico
npx wrangler email route create "suporte@seudominio.com" mail-to-file

# Ou criar rota catch-all
npx wrangler email route create "*@seudominio.com" mail-to-file
```

## Desenvolvimento Local

```bash
npm run dev
```

## Estrutura do Projeto

```
.
├── src/
│   └── index.js          # Handler principal do email
├── package.json          # Dependências do projeto
├── wrangler.toml         # Configuração do Cloudflare Worker
└── README.md            # Este arquivo
```

## Como Funciona

1. **Recebimento**: O Email Routing da Cloudflare encaminha emails para o worker
2. **Processamento**: O worker extrai metadados do email (remetente, destinatário, assunto)
3. **Armazenamento**:
   - Email completo salvo em `emails/{timestamp}_{id}.eml`
   - Metadados salvos em `metadata/{timestamp}_{id}.json`
4. **Confirmação**: Logs são gerados para acompanhamento

## Metadados Salvos

Cada email tem um arquivo JSON com os seguintes metadados:

```json
{
  "from": "remetente@exemplo.com",
  "to": "destinatario@seudominio.com",
  "subject": "Assunto do email",
  "messageId": "<id-unico@exemplo.com>",
  "receivedDate": "2025-01-15T10:30:45.123Z",
  "size": 12345
}
```

## Acessar Emails Salvos

Você pode acessar os emails salvos através da API do R2 ou pelo dashboard:

### Via Wrangler CLI

```bash
# Listar emails
npx wrangler r2 object list emails --prefix emails/

# Baixar um email específico
npx wrangler r2 object get emails/emails/2025-01-15T10-30-45-123Z_abc123.eml --file email.eml
```

### Via Dashboard

Acesse **R2** > **emails** no dashboard da Cloudflare

## Logs

Para ver logs do worker:

```bash
npx wrangler tail
```

## Segurança

- Os emails são armazenados de forma segura no R2
- Apenas usuários com acesso ao R2 bucket podem visualizar os emails
- Configure políticas de acesso apropriadas no R2 conforme necessário

## Limitações

- Tamanho máximo de email: depende dos limites do Email Routing (geralmente 25MB)
- Os emails rejeitados (por erro no worker) não serão salvos

## Troubleshooting

### Email não está sendo salvo

1. Verifique se o Email Routing está configurado corretamente
2. Verifique os logs: `npx wrangler tail`
3. Confirme que o R2 bucket existe e está acessível

### Erro de permissão no R2

Certifique-se de que o binding `EMAIL_BUCKET` está configurado corretamente no `wrangler.toml`

## Licença

MIT
