// Completa o conteúdo com tudo o que a página e o editor esperam.
// Conteúdos antigos (com cidade, email e linkedin soltos) continuam funcionando.
function completar(d) {
  const { cidade, email, linkedin, ...resto } = d;
  const lista = (v, base) => (v || []).map(x => ({ ...base, ...x, extras: x.extras || [] }));
  const contatos = d.contatos || [
    { tipo: 'Texto', rotulo: '', valor: cidade || '' },
    { tipo: 'E-mail', rotulo: '', valor: email || '' },
    { tipo: 'Link', rotulo: '', valor: linkedin || '' }
  ].filter(c => c.valor);
  const base = {
    nome: '', descricao: '', frase: '', quemSou: [], areas: [], iaTitulo: '', iaTexto: '',
    projetos: [], experiencia: [], formacao: [], ferramentas: [], idiomas: [], contatos: [], secoes: [],
    titulos: {}, mostrar: {}, extras: {}
  };
  return {
    ...base, ...resto, contatos,
    projetos: lista(d.projetos, { nome: '', status: '', resumo: '', gancho: '', solucao: '', etiquetas: [], problema: '', ia: '', link: '', cor: '#1b3469', imagem: '', conversa: [], textoBotao: 'Abrir o app' }),
    experiencia: lista(d.experiencia, { periodo: '', cargo: '', empresa: '', anterior: false }),
    formacao: lista(d.formacao, { periodo: '', curso: '', instituicao: '' }),
    secoes: lista(d.secoes, { titulo: '' }),
    titulos: { sobre: 'Quem sou', areas: 'Áreas de interesse', hub: 'Hub de projetos', projetos: 'Projetos com IA', curriculo: 'Experiência e formação', experiencia: 'Experiência', formacao: 'Formação', ferramentas: 'Ferramentas', idiomas: 'Idiomas', contato: 'Contato', ...d.titulos },
    mostrar: { sobre: true, hub: true, ia: true, projetos: true, curriculo: true, contato: true, ...d.mostrar },
    extras: { abertura: [], sobre: [], ia: [], curriculo: [], contato: [], ...d.extras }
  };
}
