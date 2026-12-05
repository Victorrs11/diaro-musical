# Spotify Web API — Diretrizes de Integração (Sonora FM)

Regras obrigatórias para qualquer implementação que utilize a **Spotify Web API** no projeto:

- **Especificação OpenAPI:** Consultar a especificação oficial em https://developer.spotify.com/reference/web-api/open-api-schema.yaml para todos os endpoints, parâmetros e schemas de resposta. Não adivinhar endpoints ou nomes de campos.
- **Autorização:** Usar o fluxo **Authorization Code with PKCE** (https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow) para dados de usuário. Se houver backend seguro, o fluxo **Authorization Code** (https://developer.spotify.com/documentation/web-api/tutorials/code-flow) também é aceitável. Usar **Client Credentials** apenas para dados públicos não vinculados a usuário. Nunca usar **Implicit Grant** (depreciado).
- **Redirect URIs:** Sempre usar URIs `HTTPS` (exceto `http://127.0.0.1` em desenvolvimento local). Nunca usar `http://localhost` ou wildcards. Referência: https://developer.spotify.com/documentation/web-api/concepts/redirect_uri.
- **Scopes:** Solicitar apenas os escopos mínimos necessários (https://developer.spotify.com/documentation/web-api/concepts/scopes) para a funcionalidade em construção. Nunca pedir escopos amplos preventivamente.
- **Gerenciamento de Tokens:** Armazenar tokens com segurança. Nunca expor o `Client Secret` no código client-side. Implementar refresh de token (https://developer.spotify.com/documentation/web-api/tutorials/refreshing-tokens) e redirecionar o usuário para nova autorização quando o refresh token expirar.
- **Rate Limits:** Implementar *exponential backoff* e respeitar o header `Retry-After` ao receber HTTP `429`. Não tentar novamente de forma imediata ou em loops contínuos.
- **Endpoints Depreciados:** Não usar endpoints depreciados. Preferir `/playlists/{id}/items` em vez de `/playlists/{id}/tracks` e usar `/me/library` em vez dos endpoints específicos por tipo.
- **Tratamento de Erros:** Tratar todos os códigos HTTP documentados no schema OpenAPI, lendo a mensagem de erro retornada para dar feedback claro ao usuário.
- **Termos de Serviço (Developer Terms):** Cumprir os termos em https://developer.spotify.com/terms — não fazer cache de conteúdo do Spotify além do necessário para uso imediato, sempre atribuir o conteúdo ao Spotify e nunca usar a API para treinar modelos de ML com dados do Spotify.
