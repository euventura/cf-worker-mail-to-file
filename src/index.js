/**
 * Cloudflare Worker para receber emails e salvá-los no R2
 */

export default {
  /**
   * Handler de email - processado quando um email é recebido
   * @param {ForwardableEmailMessage} message - Objeto do email recebido
   * @param {Env} env - Variáveis de ambiente e bindings
   * @param {ExecutionContext} ctx - Contexto de execução
   */
  async email(message, env, ctx) {
    try {
      console.log('Email recebido de:', message.from);
      console.log('Para:', message.to);

      // Gerar um nome único para o arquivo baseado no timestamp e um ID aleatório
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const randomId = crypto.randomUUID();
      const fileName = `emails/${timestamp}_${randomId}.eml`;

      // Extrair metadados do email
      const metadata = {
        from: message.from,
        to: message.to,
        subject: message.headers.get('subject') || '(sem assunto)',
        messageId: message.headers.get('message-id') || randomId,
        receivedDate: new Date().toISOString(),
        size: 0 // será preenchido depois
      };

      // Converter o email para ArrayBuffer para salvar no R2
      const emailRaw = await streamToArrayBuffer(message.raw);
      metadata.size = emailRaw.byteLength;

      // Salvar o email no R2
      await env.EMAIL_BUCKET.put(fileName, emailRaw, {
        httpMetadata: {
          contentType: 'message/rfc822',
        },
        customMetadata: {
          from: metadata.from,
          to: metadata.to,
          subject: metadata.subject,
          messageId: metadata.messageId,
          receivedDate: metadata.receivedDate,
          size: metadata.size.toString()
        }
      });

      console.log(`Email salvo com sucesso: ${fileName}`);

      // Também salvar um arquivo JSON com metadados para fácil consulta
      const metadataFileName = `metadata/${timestamp}_${randomId}.json`;
      await env.EMAIL_BUCKET.put(
        metadataFileName,
        JSON.stringify(metadata, null, 2),
        {
          httpMetadata: {
            contentType: 'application/json',
          }
        }
      );

      console.log(`Metadados salvos: ${metadataFileName}`);

    } catch (error) {
      console.error('Erro ao processar email:', error);
      // Em caso de erro, o email será rejeitado
      throw error;
    }
  }
};

/**
 * Converte um ReadableStream para ArrayBuffer
 * @param {ReadableStream} stream
 * @returns {Promise<ArrayBuffer>}
 */
async function streamToArrayBuffer(stream) {
  const reader = stream.getReader();
  const chunks = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }

  // Calcular tamanho total
  const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);

  // Combinar todos os chunks em um único ArrayBuffer
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }

  return result.buffer;
}
