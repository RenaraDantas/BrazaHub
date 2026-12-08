const tamanhoMinimo = 8;

export const mensagemRequisitosSenha =
  `Use pelo menos ${tamanhoMinimo} caracteres, incluindo letras (A–Z) e números (0–9).`;

export function atendeRequisitosSenha(senha: string): boolean {
  return senha.length >= tamanhoMinimo && /[a-z]/i.test(senha) && /[0-9]/.test(senha);
}
