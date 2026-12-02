const firebaseConfig = { apiKey: "AIzaSyAo-P6CDEoZwDljmLOs9M4vyM8KVNpVNbQ", authDomain: "aplicativo-78b22.firebaseapp.com", databaseURL: "https://aplicativo-78b22-default-rtdb.firebaseio.com", projectId: "aplicativo-78b22", storageBucket: "aplicativo-78b22.firebasestorage.app", messagingSenderId: "284898522347", appId: "1:284898522347:web:fe02f582cec1ad53cafaae", measurementId: "G-87VNV9Q3EJ" };
if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const auth = firebase.auth(); const db = firebase.database();

let usuarioLogadoUid = null; let usuarioLogadoEmail = "";
function refUsuario(caminho) { return db.ref(`usuarios/${usuarioLogadoUid}/${caminho}`); }

auth.onAuthStateChanged(user => {
    if (!user) { window.location.href = 'index.html'; return; }
    usuarioLogadoUid = user.uid; usuarioLogadoEmail = user.email || "";
    document.getElementById('conteudo-principal').style.display = 'block';
    carregarMeuPerfil(); carregarPainelGeral(); carregarListaPessoas(); carregarFinancas(); verificarEReiniciarMesCaixinhas(); carregarCaixinhas();
});

function finalizarSessao() {
    if (confirm("Deseja realmente sair?")) auth.signOut().then(() => { window.location.href = 'index.html'; });
}

function formatarMoedaBR(valor) {
    return 'R$ ' + Number(valor || 0).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

const valoresAtuaisAnimados = {};
function animarValorMonetario(elemento, valorFinal) {
    if (!elemento) return;
    const idEl = elemento.id || Math.random();
    let valorInicial = valoresAtuaisAnimados[idEl] || 0;
    valoresAtuaisAnimados[idEl] = valorFinal;
    
    const duracao = 600;
    const inicioTempo = performance.now();

    function passo(tempoAtual) {
        const progresso = Math.min((tempoAtual - inicioTempo) / duracao, 1);
        const ease = 1 - Math.pow(1 - progresso, 3);
        const valorAtual = valorInicial + (valorFinal - valorInicial) * ease;
        elemento.textContent = formatarMoedaBR(valorAtual);
        if (progresso < 1) {
            requestAnimationFrame(passo);
        } else {
            elemento.textContent = formatarMoedaBR(valorFinal);
        }
    }
    requestAnimationFrame(passo);
}

function iniciarParticulas() {
    const canvas = document.getElementById('canvas-particulas');
    if (!canvas) return; const ctx = canvas.getContext('2d');
    let largura = canvas.width = window.innerWidth, altura = canvas.height = window.innerHeight;
    window.addEventListener('resize', () => { largura = canvas.width = window.innerWidth; altura = canvas.height = window.innerHeight; });
    const particulas = Array.from({ length: 35 }, () => ({ x: Math.random() * largura, y: Math.random() * altura, raio: Math.random() * 2 + 0.8, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, alpha: Math.random() * 0.35 + 0.1 }));
    function animar() {
        ctx.clearRect(0, 0, largura, altura);
        const tema = document.documentElement.getAttribute('data-theme');
        let corBase = tema === 'emerald' ? '16, 185, 129' : (tema === 'cyber' ? '168, 85, 247' : (tema === 'sunset' ? '244, 63, 94' : (tema === 'light' ? '37, 99, 235' : '59, 130, 246')));
        particulas.forEach(p => {
            p.x += p.vx; p.y += p.vy;
            if (p.x < 0 || p.x > largura) p.vx *= -1; if (p.y < 0 || p.y > altura) p.vy *= -1;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.raio, 0, Math.PI * 2); ctx.fillStyle = `rgba(${corBase}, ${p.alpha})`; ctx.fill();
        });
        requestAnimationFrame(animar);
    }
    animar();
}

const temasDisponiveis = ['dark', 'light', 'emerald', 'cyber', 'sunset'];
function aplicarTema(nomeTema) {
    document.documentElement.setAttribute('data-theme', nomeTema);
    localStorage.setItem('painel_tema_preferido', nomeTema);
    document.querySelectorAll('.btn-tema').forEach(btn => { btn.classList.toggle('ativo', btn.getAttribute('data-tema-btn') === nomeTema); });
    if (ultimoDadosGrafico) atualizarGraficosTopo(ultimoDadosGrafico.emprestado, ultimoDadosGrafico.recebido, ultimoDadosGrafico.pendente, ultimoDadosGrafico.entradas, ultimoDadosGrafico.gastos);
}
function alternarTemaRapido() {
    const atual = document.documentElement.getAttribute('data-theme') || 'dark';
    const proximo = temasDisponiveis[(temasDisponiveis.indexOf(atual) + 1) % temasDisponiveis.length];
    aplicarTema(proximo);
    notificar(`Tema alterado com sucesso!`);
}

function notificar(mensagem, tipo = 'sucesso') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    toast.innerHTML = `<i class="bi ${tipo === 'erro' ? 'bi-exclamation-octagon-fill' : 'bi-check-circle-fill'}"></i> <span>${mensagem}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function mostrarTela(nomeTela, elemento) {
    document.querySelectorAll('.tela').forEach(t => t.classList.remove('visivel'));
    document.querySelectorAll('.item-menu').forEach(i => i.classList.remove('ativo'));
    const tAlvo = document.getElementById(nomeTela);
    if (tAlvo) tAlvo.classList.add('visivel');
    
    if (elemento) {
        elemento.classList.add('ativo');
    } else {
        const mapeamento = { 'painelgeral': 0, 'telaclientes': 1, 'tela-caixinhas': 2, 'tela-financas': 3, 'tela-perfil': 4 };
        const itensMenu = document.querySelectorAll('.item-menu');
        const idx = mapeamento[nomeTela];
        if (idx !== undefined && itensMenu[idx]) itensMenu[idx].classList.add('ativo');
    }
    if (nomeTela === 'telaclientes') voltarLista();
}

function irParaHistoricoFiltrado(tipoFiltro) {
    const itemFinancasMenu = document.querySelectorAll('.item-menu')[3];
    mostrarTela('tela-financas', itemFinancasMenu);
    filtrarExtratoFinancas(tipoFiltro);
    notificar(`Exibindo histórico de ${tipoFiltro}.`, 'aviso');
}

function abrirModalAjuda() { document.getElementById('modal-ajuda').classList.add('aberto'); }
function fecharModalAjuda() { document.getElementById('modal-ajuda').classList.remove('aberto'); }

window.onload = () => {
    aplicarTema(localStorage.getItem('painel_tema_preferido') || 'dark');
    iniciarParticulas(); ativarFormatacaoMoeda(); ativarFormatacaoTelefone(); ativarFormatacaoCPF();
    document.querySelectorAll('[type="date"]').forEach(el => { if(!el.value) el.valueAsDate = new Date(); });
};

function ativarFormatacaoMoeda() {
    document.querySelectorAll('.input-moeda').forEach(input => {
        input.addEventListener('input', (e) => {
            let valor = e.target.value.replace(/\D/g, '');
            if (valor === '') { e.target.value = ''; return; }
            valor = (parseFloat(valor) / 100).toFixed(2).replace('.', ',');
            e.target.value = valor.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        });
    });
}
function ativarFormatacaoTelefone() {
    ['modal-tel', 'input-meu-tel'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', (e) => {
            let v = e.target.value.replace(/\D/g, '').slice(0, 11);
            if (v.length > 6) v = `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`;
            else if (v.length > 2) v = `(${v.slice(0, 2)}) ${v.slice(2)}`;
            else if (v.length > 0) v = `(${v}`;
            e.target.value = v;
        });
    });
}
function ativarFormatacaoCPF() {
    const el = document.getElementById('input-meu-cpf');
    if (!el) return;
    el.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, '').slice(0, 11);
        v = v.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
        e.target.value = v;
    });
}
function converterMoedaParaFloat(valorStr) {
    if (!valorStr) return 0;
    if (typeof valorStr === 'number') return valorStr;
    return parseFloat(valorStr.toString().replace(/\./g, '').replace(',', '.')) || 0;
}
function toggleFormularioPerfil() {
    const painel = document.getElementById('painel-editar-perfil');
    const btn = document.getElementById('btn-toggle-perfil');
    if (painel.style.display === 'none') { painel.style.display = 'block'; btn.innerHTML = '<i class="bi bi-x-lg"></i> Fechar'; }
    else { painel.style.display = 'none'; btn.innerHTML = '<i class="bi bi-pencil-square"></i> Editar Meus Dados & Metas'; }
}

function carregarMeuPerfil() {
    refUsuario('configuracao/perfil').on('value', snapshot => {
        const dados = snapshot.val() || {};
        const nome = dados.nome || usuarioLogadoEmail.split('@')[0] || "Usuário";
        document.getElementById('mostrarNome').textContent = nome;
        document.getElementById('perfil-nome-exibir').textContent = nome;
        document.getElementById('perfil-email-exibir').textContent = dados.email || usuarioLogadoEmail;
        document.getElementById('perfil-cpf-exibir').textContent = dados.cpf ? mascararCPF(dados.cpf.replace(/\D/g, '')) : "Não informado";
        document.getElementById('perfil-tel-exibir').textContent = dados.telefone || "Não informado";
        document.getElementById('input-meu-nome').value = dados.nome || "";
        document.getElementById('input-meu-cpf').value = dados.cpf || "";
        document.getElementById('input-meu-tel').value = dados.telefone || "";
        document.getElementById('input-minha-foto').value = dados.foto || "";
        document.getElementById('input-meta-financeira').value = dados.metaFinanceira > 0 ? dados.metaFinanceira.toFixed(2).replace('.', ',') : "";
        document.getElementById('perfil-meta-exibir').textContent = formatarMoedaBR(dados.metaFinanceira || 0);
        const htmlFoto = (dados.foto && dados.foto.startsWith('http')) ? `<img src="${dados.foto}" alt="Avatar">` : `<i class="bi bi-person-fill"></i>`;
        document.getElementById('avatar-usuario').innerHTML = htmlFoto;
        document.getElementById('perfil-foto-grande').innerHTML = htmlFoto;
    });
}
function mascararCPF(cpf) { return cpf.length === 11 ? `${cpf.slice(0, 3)}.*****.${cpf.slice(9)}` : "Não informado"; }
function salvarMeuPerfil() {
    refUsuario('configuracao/perfil').update({
        nome: document.getElementById('input-meu-nome').value.trim(),
        cpf: document.getElementById('input-meu-cpf').value.trim(),
        telefone: document.getElementById('input-meu-tel').value.trim(),
        email: usuarioLogadoEmail,
        foto: document.getElementById('input-minha-foto').value.trim(),
        metaFinanceira: converterMoedaParaFloat(document.getElementById('input-meta-financeira').value)
    }).then(() => { notificar('Perfil atualizado com sucesso!'); toggleFormularioPerfil(); });
}
function apagarMeusDados() {
    if (confirm("Deseja apagar todos os seus dados da conta?")) {
        Promise.all([refUsuario('pessoas').remove(), refUsuario('emprestimos').remove(), refUsuario('vendas').remove(), refUsuario('financas').remove(), refUsuario('caixinhas').remove()]).then(() => notificar('Dados limpos com sucesso.', 'aviso'));
    }
}

let meuGrafico = null, meuGraficoPizza = null, ultimoDadosGrafico = null;
function carregarPainelGeral() {
    refUsuario('emprestimos').on('value', empSnap => {
        refUsuario('vendas').on('value', venSnap => {
            refUsuario('financas').on('value', finSnap => {
                let totalInv = 0, totalRec = 0, totalSaida = 0;
                empSnap.forEach(p => p.forEach(e => { totalInv += Number(e.val().valorTotal || 0); totalSaida += Number(e.val().valor || 0); if (e.val().parcelasDetalhes) e.val().parcelasDetalhes.forEach(x => { if (x.paga) totalRec += Number(x.valor || 0); }); }));
                venSnap.forEach(p => p.forEach(v => { totalInv += Number(v.val().valorTotal || 0); totalSaida += Number(v.val().custo || 0); if (v.val().parcelasDetalhes) v.val().parcelasDetalhes.forEach(x => { if (x.paga) totalRec += Number(x.valor || 0); }); }));
                const pendente = Math.max(0, totalInv - totalRec);

                let totalEnt = 0, totalGas = 0;
                if (finSnap.exists()) finSnap.forEach(f => { const val = Number(f.val().valor || 0); if (f.val().tipo === 'entrada') totalEnt += val; else totalGas += val; });

                const saldoConta = totalEnt - totalGas - totalSaida;
                const saldoLiquido = saldoConta + pendente;

                document.getElementById('painel-saldo-conta-topo').textContent = formatarMoedaBR(saldoConta);
                animarValorMonetario(document.getElementById('painel-saldo-liquido'), saldoLiquido);
                animarValorMonetario(document.getElementById('painel-emprestado'), totalInv);
                animarValorMonetario(document.getElementById('painel-recebido'), totalRec);
                animarValorMonetario(document.getElementById('painel-pendente'), pendente);
                animarValorMonetario(document.getElementById('painel-total-entradas'), totalEnt);
                animarValorMonetario(document.getElementById('painel-total-gastos'), totalGas);

                ultimoDadosGrafico = { emprestado: totalInv, recebido: totalRec, pendente, entradas: totalEnt, gastos: totalGas };
                atualizarGraficosTopo(totalInv, totalRec, pendente, totalEnt, totalGas);
            });
        });
    });
}

function atualizarGraficosTopo(emp, rec, pend, ent, gas) {
    const estilos = getComputedStyle(document.documentElement);
    const corTexto = estilos.getPropertyValue('--texto-claro').trim() || '#94a3b8';
    const corPrincipal = estilos.getPropertyValue('--texto').trim() || '#f8fafc';
    const corGrid = estilos.getPropertyValue('--grid-grafico').trim() || '#233567';

    const cBar = document.getElementById('graficoPrincipal');
    if (cBar) {
        if (meuGrafico) meuGrafico.destroy();
        meuGrafico = new Chart(cBar.getContext('2d'), {
            type: 'bar',
            data: { labels: ['Invest/Vendas', 'Recebido', 'Pendente', 'Entradas', 'Gastos'], datasets: [{ data: [emp, rec, pend, ent, gas], backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#06b6d4', '#ef4444'], borderRadius: 8 }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { color: corTexto }, grid: { color: corGrid } }, x: { ticks: { color: corTexto }, grid: { display: false } } } }
        });
    }
    const cPizza = document.getElementById('graficoPizza');
    if (cPizza) {
        if (meuGraficoPizza) meuGraficoPizza.destroy();
        meuGraficoPizza = new Chart(cPizza.getContext('2d'), {
            type: 'doughnut',
            data: { labels: ['Entradas', 'Gastos'], datasets: [{ data: [ent, gas], backgroundColor: ['#10b981', '#ef4444'], borderWidth: 0 }] },
            options: { responsive: true, maintainAspectRatio: false, cutout: '68%', plugins: { legend: { position: 'bottom', labels: { color: corPrincipal, font: { size: 12, weight: '600' } } } } }
        });
    }
}

let pessoaAtualUid = null, empDetalheId = null, vendaDetalheId = null, cachePessoas = [];
function alternarSubAba(aba) {
    document.getElementById('tab-sub-inv').classList.toggle('ativo', aba === 'investimentos');
    document.getElementById('tab-sub-ven').classList.toggle('ativo', aba === 'vendas');
    document.getElementById('sub-secao-investimentos').style.display = aba === 'investimentos' ? 'block' : 'none';
    document.getElementById('sub-secao-vendas').style.display = aba === 'vendas' ? 'block' : 'none';
}

function carregarListaPessoas() {
    const container = document.getElementById('lista-pessoas');
    if (!container) return;
    refUsuario('pessoas').on('value', pSnap => {
        if (!pSnap.exists()) { cachePessoas = []; container.innerHTML = '<div class="vazio">Nenhum cliente cadastrado.</div>'; return; }
        refUsuario('emprestimos').once('value', empSnap => {
            refUsuario('vendas').once('value', venSnap => {
                cachePessoas = [];
                pSnap.forEach(child => {
                    const p = child.val(); const uid = child.key; const temFoto = p.foto && p.foto.startsWith('http');
                    let pendente = 0;
                    if (empSnap.child(uid).exists()) empSnap.child(uid).forEach(e => { let r = Number(e.val().valorTotal || 0); if (e.val().parcelasDetalhes) e.val().parcelasDetalhes.forEach(x => { if (x.paga) r -= Number(x.valor || 0); }); pendente += Math.max(0, r); });
                    if (venSnap.child(uid).exists()) venSnap.child(uid).forEach(v => { let r = Number(v.val().valorTotal || 0); if (v.val().parcelasDetalhes) v.val().parcelasDetalhes.forEach(x => { if (x.paga) r -= Number(x.valor || 0); }); pendente += Math.max(0, r); });
                    cachePessoas.push({ uid, p, temFoto, pendentePessoa: pendente });
                });
                renderizarGridClientes(cachePessoas);
            });
        });
    });
}

// FUNÇÃO ATUALIZADA PARA ENVIAR WHATSAPP FORMATADO COM OS CAMPOS PEDIDOS E O RODAPÉ "Sistema Financeiro 2.0"
function enviarCobrancaWhatsApp(nome, valor, data, juros, parcelas, total, telefone) {
    if (!telefone) {
        notificar('Este cliente não possui telefone cadastrado.', 'aviso');
        return;
    }
    const telLimpo = telefone.replace(/\D/g, '');
    const mensagem = `📊 *RESUMO DO INVESTIMENTO / ACORDO*\n\n` +
                     `👤 *Nome:* ${nome}\n` +
                     `💵 *Valor:* ${formatarMoedaBR(valor)}\n` +
                     `📅 *Data:* ${data ? data.split('-').reverse().join('/') : ''}\n` +
                     `📈 *Juros:* ${juros}%\n` +
                     `🔢 *Parcelas:* ${parcelas}x de ${formatarMoedaBR(total / parcelas)}\n` +
                     `💰 *Total:* ${formatarMoedaBR(total)}\n\n` +
                     `--- *Sistema Financeiro 2.0*`;

    window.open(`https://wa.me/55${telLimpo}?text=${encodeURIComponent(mensagem)}`, '_blank');
}

function renderizarGridClientes(lista) {
    const container = document.getElementById('lista-pessoas');
    if (!container) return;
    if (lista.length === 0) { container.innerHTML = '<div class="vazio">Nenhum cliente encontrado.</div>'; return; }
    container.innerHTML = '';
    lista.forEach(({ uid, p, temFoto, pendentePessoa }) => {
        let btnWp = p.telefone ? `<a href="javascript:void(0)" onclick="event.stopPropagation(); window.open('https://wa.me/55${p.telefone.replace(/\D/g, '')}?text=${encodeURIComponent('Olá ' + p.nome + ', passando para falar sobre seus pagamentos.')}', '_blank');" class="btn-whatsapp"><img src="https://www.google.com/s2/favicons?domain=whatsapp.com&sz=32" class="favicon-wp"> WhatsApp</a>` : '';
        container.innerHTML += `
            <div class="card-pessoa" onclick="abrirPerfil('${uid}')">
                <div class="linha-principal">
                    <div class="mini-foto">${temFoto ? `<img src="${p.foto}">` : `<i class="bi bi-person-fill"></i>`}</div>
                    <div class="dados-pessoa"><div class="nome">${p.nome}</div><div class="tel"><i class="bi bi-telephone"></i> ${p.telefone || 'Sem telefone'}</div></div>
                </div>
                <div class="card-pessoa-rodape"><div class="valor-total">${formatarMoedaBR(pendentePessoa)}</div>${btnWp}</div>
            </div>`;
    });
}
function filtrarClientes() {
    const t = document.getElementById('input-busca-clientes').value.toLowerCase();
    renderizarGridClientes(cachePessoas.filter(i => i.p.nome.toLowerCase().includes(t)));
}

function abrirPerfil(uid) {
    pessoaAtualUid = uid;
    refUsuario('pessoas/' + uid).once('value', snap => {
        if (!snap.exists()) return;
        const p = snap.val();
        document.getElementById('foto-perfil').innerHTML = (p.foto && p.foto.startsWith('http')) ? `<img src="${p.foto}">` : `<i class="bi bi-person-fill"></i>`;
        document.getElementById('nome-pessoa').textContent = p.nome;
        document.getElementById('tel-pessoa').innerHTML = `<i class="bi bi-telephone"></i> ${p.telefone || 'Sem telefone'}`;
        document.getElementById('obs-pessoa').textContent = p.descricao || 'Sem observações adicionais';
        
        // Botão com a função formatada atualizada
        document.getElementById('container-whatsapp').innerHTML = p.telefone ? `<a href="javascript:void(0)" onclick="enviarCobrancaWhatsApp('${p.nome}', 0, '', 0, 1, 0, '${p.telefone}')" class="btn-whatsapp"><img src="https://www.google.com/s2/favicons?domain=whatsapp.com&sz=32" class="favicon-wp"> Enviar Resumo WhatsApp</a>` : '';
        
        document.getElementById('secao-lista').classList.remove('visivel');
        document.getElementById('secao-perfil').classList.add('visivel');
        escutarDadosDaPessoa(uid); escutarVendasDaPessoa(uid); limparForm(); limparFormVenda(); alternarSubAba('investimentos');
    });
}
function voltarLista() {
    if (pessoaAtualUid) { refUsuario('emprestimos/' + pessoaAtualUid).off(); refUsuario('vendas/' + pessoaAtualUid).off(); }
    pessoaAtualUid = null;
    document.getElementById('secao-perfil').classList.remove('visivel');
    document.getElementById('secao-lista').classList.add('visivel');
    carregarListaPessoas();
}

function escutarDadosDaPessoa(uid) {
    const hist = document.getElementById('lista-historico');
    refUsuario('emprestimos/' + uid).on('value', snap => {
        let totalEmp = 0, totalGeral = 0, pago = 0, lista = [];
        snap.forEach(d => { const e = d.val(); lista.push({ id: d.key, ...e }); totalEmp += Number(e.valor || 0); totalGeral += Number(e.valorTotal || 0); if (e.parcelasDetalhes) e.parcelasDetalhes.forEach(x => { if (x.paga) pago += Number(x.valor || 0); }); });
        refUsuario('vendas/' + uid).once('value', vSnap => {
            vSnap.forEach(d => { const v = d.val(); totalGeral += Number(v.valorTotal || 0); if (v.parcelasDetalhes) v.parcelasDetalhes.forEach(x => { if (x.paga) pago += Number(x.valor || 0); }); });
            const aReceber = Math.max(0, totalGeral - pago);
            const prog = totalGeral > 0 ? Math.round((pago / totalGeral) * 100) : 0;
            document.getElementById('total-emprestado').textContent = formatarMoedaBR(totalGeral);
            document.getElementById('total-a-receber').textContent = formatarMoedaBR(aReceber);
            document.getElementById('valor-pago').textContent = formatarMoedaBR(pago);
            document.getElementById('porcentagem-pago').textContent = `${prog}%`;
            document.getElementById('barra-progresso').style.width = `${prog}%`;
        });
        if (!hist) return;
        if (lista.length === 0) { hist.innerHTML = '<div class="vazio">Nenhum investimento registrado.</div>'; return; }
        lista.sort((a, b) => new Date(b.data) - new Date(a.data)); hist.innerHTML = '';
        lista.forEach(e => {
            let pagas = 0; if (e.parcelasDetalhes) e.parcelasDetalhes.forEach(x => { if (x.paga) pagas++; });
            let htmlP = ''; if (e.parcelasDetalhes) e.parcelasDetalhes.forEach(x => { htmlP += `<div class="parcela-chip ${x.paga ? 'paga' : 'pendente'}" onclick="event.stopPropagation(); alternarParcela('${e.id}', ${x.numero - 1})">${x.numero}ª: ${formatarMoedaBR(x.valor)}<br><small>${x.paga ? 'Recebida' : 'Pendente'}</small></div>`; });
            hist.innerHTML += `
                <div class="item-hist" onclick="abrirDetalhes('${e.id}')">
                    <div class="hist-topo"><span style="font-size:11px;color:var(--texto-claro);"><i class="bi bi-calendar3"></i> ${e.data ? e.data.split('-').reverse().join('/') : ''}</span><button class="btn-opcoes-emp" onclick="event.stopPropagation(); abrirDetalhes('${e.id}')"><i class="bi bi-three-dots-vertical"></i></button></div>
                    <div class="hist-valores"><span>Investido: ${formatarMoedaBR(e.valor)}</span><span class="hist-total">Total: ${formatarMoedaBR(e.valorTotal)}</span></div>
                    <div style="font-size:11px;color:var(--texto-claro);margin-bottom:4px;">Parcelas (${pagas}/${e.parcelas}):</div>
                    <div class="parcelas-grid-inline">${htmlP}</div>
                </div>`;
        });
    });
}

function escutarVendasDaPessoa(uid) {
    const container = document.getElementById('lista-vendas-produtos');
    if (!container) return;
    refUsuario('vendas/' + uid).on('value', snap => {
        if (!snap.exists()) { container.innerHTML = '<div class="vazio">Nenhuma venda de produto registrada.</div>'; return; }
        let lista = []; snap.forEach(d => lista.push({ id: d.key, ...d.val() }));
        lista.sort((a, b) => new Date(b.data) - new Date(a.data)); container.innerHTML = '';
        let grid = '<div class="grid-vendas-cards">';
        lista.forEach(v => {
            const foto = (v.foto && v.foto.startsWith('http')) ? v.foto : 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=300';
            grid += `<div class="card-venda-imagem" onclick="abrirDetalhesVenda('${v.id}')"><div class="card-venda-img-box"><img src="${foto}" alt="${v.produto}"></div><div class="card-venda-legenda">${v.produto}</div></div>`;
        });
        container.innerHTML = grid + '</div>';
    });
}

function salvarEmprestimo() {
    const valor = converterMoedaParaFloat(document.getElementById('valor').value);
    const parcelas = parseInt(document.getElementById('parcelas').value);
    const juros = converterMoedaParaFloat(document.getElementById('juros').value);
    const data = document.getElementById('data').value;
    if (!valor || !parcelas || !data) { notificar('Preencha os campos obrigatórios.', 'aviso'); return; }
    const valorTotal = valor + (valor * juros / 100);
    const parcelasDetalhes = Array.from({ length: parcelas }, (_, i) => ({ numero: i + 1, valor: valorTotal / parcelas, paga: false }));
    const editId = document.getElementById('editando-id').value;
    const baseRef = refUsuario('emprestimos/' + pessoaAtualUid);
    if (editId) baseRef.child(editId).update({ valor, juros, parcelas, valorTotal, data, parcelasDetalhes }).then(() => { limparForm(); notificar('Investimento atualizado!'); });
    else baseRef.push().set({ valor, juros, parcelas, valorTotal, data, parcelasDetalhes }).then(() => { limparForm(); notificar('Investimento registrado!'); });
}

function salvarVenda() {
    const produto = document.getElementById('venda-produto').value.trim();
    const custo = converterMoedaParaFloat(document.getElementById('venda-custo').value);
    const valorTotal = converterMoedaParaFloat(document.getElementById('venda-valor').value);
    const parcelas = parseInt(document.getElementById('venda-parcelas').value);
    const data = document.getElementById('venda-data').value;
    const foto = document.getElementById('venda-foto').value.trim();
    if (!produto || !valorTotal || !parcelas || !data) { notificar('Preencha os campos obrigatórios.', 'aviso'); return; }
    const lucro = valorTotal - custo;
    const parcelasDetalhes = Array.from({ length: parcelas }, (_, i) => ({ numero: i + 1, valor: valorTotal / parcelas, paga: false }));
    const editId = document.getElementById('editando-venda-id').value;
    const baseRef = refUsuario('vendas/' + pessoaAtualUid);
    if (editId) baseRef.child(editId).update({ produto, custo, valorTotal, lucro, parcelas, data, foto, parcelasDetalhes }).then(() => { limparFormVenda(); notificar('Venda atualizada!'); });
    else baseRef.push().set({ produto, custo, valorTotal, lucro, parcelas, data, foto, parcelasDetalhes }).then(() => { limparFormVenda(); notificar('Venda registrada!'); });
}

function alternarParcela(id, idx) {
    const ref = refUsuario(`emprestimos/${pessoaAtualUid}/${id}/parcelasDetalhes/${idx}/paga`);
    ref.once('value', s => ref.set(!s.val()));
}
function alternarParcelaVenda(id, idx) {
    const ref = refUsuario(`vendas/${pessoaAtualUid}/${id}/parcelasDetalhes/${idx}/paga`);
    ref.once('value', s => { ref.set(!s.val()).then(() => abrirDetalhesVenda(id)); });
}
function quitarTodasVenda() {
    if (!vendaDetalheId) return;
    refUsuario(`vendas/${pessoaAtualUid}/${vendaDetalheId}`).once('value', snap => {
        if (!snap.exists()) return;
        const v = snap.val();
        if (v.parcelasDetalhes) { v.parcelasDetalhes.forEach(p => p.paga = true); refUsuario(`vendas/${pessoaAtualUid}/${vendaDetalheId}`).update({ parcelasDetalhes: v.parcelasDetalhes }).then(() => { notificar('Todas as parcelas quitadas!'); abrirDetalhesVenda(vendaDetalheId); }); }
    });
}

function salvarFinanca() {
    const tipo = document.getElementById('fin-tipo').value;
    const titulo = document.getElementById('fin-titulo').value.trim();
    const valor = converterMoedaParaFloat(document.getElementById('fin-valor').value);
    const categoria = document.getElementById('fin-categoria').value;
    const data = document.getElementById('fin-data').value;
    if (!titulo || !valor || !data) { notificar('Preencha os campos.', 'aviso'); return; }
    
    if (tipo === 'gasto') {
        refUsuario('caixinhas').once('value', cSnap => {
            if (cSnap.exists()) {
                cSnap.forEach(cDoc => {
                    const c = cDoc.val();
                    if (c.nome.toLowerCase() === categoria.toLowerCase()) {
                        const novoSaldo = Math.max(0, Number(c.saldo || 0) - valor);
                        refUsuario(`caixinhas/${cDoc.key}`).update({ saldo: novoSaldo });
                    }
                });
            }
        });
    }

    refUsuario('financas').push().set({ tipo, titulo, valor, categoria, data }).then(() => {
        document.getElementById('fin-titulo').value = ''; document.getElementById('fin-valor').value = '';
        notificar('Lançamento salvo com sucesso!');
    });
}

let cacheFinancasGlobal = [];
function carregarFinancas() {
    const container = document.getElementById('lista-financas');
    if (!container) return;
    refUsuario('financas').on('value', snap => {
        const elEnt = document.getElementById('fin-total-entradas'), elGas = document.getElementById('fin-total-gastos');
        if (!snap.exists()) { cacheFinancasGlobal = []; container.innerHTML = '<div class="vazio">Nenhum lançamento.</div>'; if(elEnt)elEnt.textContent='R$ 0,00'; if(elGas)elGas.textContent='R$ 0,00'; return; }
        let totalEnt = 0, totalGas = 0; cacheFinancasGlobal = [];
        snap.forEach(d => cacheFinancasGlobal.push({ id: d.key, ...d.val() }));
        cacheFinancasGlobal.sort((a, b) => new Date(b.data) - new Date(a.data));
        
        cacheFinancasGlobal.forEach(f => {
            const val = Number(f.valor || 0);
            if (f.tipo === 'entrada') totalEnt += val; else totalGas += val;
        });

        if (elEnt) elEnt.textContent = formatarMoedaBR(totalEnt);
        if (elGas) elGas.textContent = formatarMoedaBR(totalGas);
        renderizarExtratoFinancas(cacheFinancasGlobal);
    });
}

function renderizarExtratoFinancas(lista) {
    const container = document.getElementById('lista-financas');
    if (!container) return;
    if (lista.length === 0) { container.innerHTML = '<div class="vazio">Nenhum lançamento encontrado para este filtro.</div>'; return; }
    container.innerHTML = '';
    lista.forEach(f => {
        const val = Number(f.valor || 0);
        const cor = f.tipo === 'entrada' ? 'var(--cor-verde)' : 'var(--cor-vermelho)';
        container.innerHTML += `<div class="item-hist" style="display:flex;justify-content:space-between;align-items:center;cursor:default;"><div style="text-align:left;"><strong>${f.titulo}</strong><br><small style="color:var(--texto-claro);">${f.categoria} • ${f.data.split('-').reverse().join('/')}</small></div><div style="display:flex;align-items:center;gap:10px;"><span style="color:${cor};font-weight:700;">${f.tipo === 'entrada' ? '+' : '-'} ${formatarMoedaBR(val)}</span><button class="btn-icone btn-apagar" onclick="refUsuario('financas/${f.id}').remove()" style="width:34px;height:34px;border-radius:8px;background:var(--cor-fundo-secundario);border:1px solid var(--cor-borda);color:var(--cor-vermelho);cursor:pointer;"><i class="bi bi-trash-fill"></i></button></div></div>`;
    });
}

function filtrarExtratoFinancas(tipo) {
    if (tipo === 'todos') {
        renderizarExtratoFinancas(cacheFinancasGlobal);
    } else {
        renderizarExtratoFinancas(cacheFinancasGlobal.filter(f => f.tipo === tipo));
    }
}

function abrirModalPessoa() { document.getElementById('modal-titulo').textContent = 'Novo Cliente'; document.getElementById('modal-id').value = ''; document.getElementById('modal-nome').value = ''; document.getElementById('modal-tel').value = ''; document.getElementById('modal-obs').value = ''; document.getElementById('modal-foto').value = ''; document.getElementById('modal-pessoa').classList.add('aberto'); }
function fecharModal() { document.getElementById('modal-pessoa').classList.remove('aberto'); }
function abrirModalEditarPessoa() {
    if (!pessoaAtualUid) return;
    refUsuario('pessoas/' + pessoaAtualUid).once('value', s => {
        if (!s.exists()) return; const p = s.val();
        document.getElementById('modal-titulo').textContent = 'Editar Cliente';
        document.getElementById('modal-id').value = pessoaAtualUid;
        document.getElementById('modal-nome').value = p.nome || '';
        document.getElementById('modal-tel').value = p.telefone || '';
        document.getElementById('modal-obs').value = p.descricao || '';
        document.getElementById('modal-foto').value = p.foto || '';
        document.getElementById('modal-pessoa').classList.add('aberto');
    });
}
function salvarPessoa() {
    const nome = document.getElementById('modal-nome').value.trim();
    if (!nome) { notificar('Nome obrigatório.', 'aviso'); return; }
    const id = document.getElementById('modal-id').value;
    const dados = { nome, telefone: document.getElementById('modal-tel').value, descricao: document.getElementById('modal-obs').value, foto: document.getElementById('modal-foto').value };
    if (id) refUsuario('pessoas/' + id).update(dados).then(() => { fecharModal(); abrirPerfil(id); notificar('Cliente atualizado!'); });
    else { const r = refUsuario('pessoas').push(); r.set({ uid: r.key, ...dados }).then(() => { fecharModal(); notificar('Cliente cadastrado!'); }); }
}
function confirmarExcluirPessoa() {
    if (confirm('Deseja excluir este cliente e seus dados?')) Promise.all([refUsuario('pessoas/' + pessoaAtualUid).remove(), refUsuario('emprestimos/' + pessoaAtualUid).remove(), refUsuario('vendas/' + pessoaAtualUid).remove()]).then(() => { voltarLista(); notificar('Cliente removido.', 'aviso'); });
}

function abrirDetalhes(id) {
    empDetalheId = id;
    refUsuario(`emprestimos/${pessoaAtualUid}/${id}`).once('value', s => {
        if (!s.exists()) return; const e = s.val();
        refUsuario('pessoas/' + pessoaAtualUid).once('value', ps => {
            const p = ps.val() || {};
            
            // Atualiza o botão de WhatsApp dentro do modal de detalhes para injetar os dados corretos do investimento
            let botaoWpModal = p.telefone ? `<button class="btn-whatsapp" onclick="enviarCobrancaWhatsApp('${p.nome}', ${e.valor}, '${e.data}', ${e.juros || 0}, ${e.parcelas}, ${e.valorTotal}, '${p.telefone}')" style="margin-top:10px; width:100%; justify-content:center;"><i class="bi bi-whatsapp"></i> Enviar Cobrança WhatsApp</button>` : '';

            document.getElementById('conteudo-detalhes').innerHTML = `
                <div class="topo-detalhes-modal"><h3 style="margin:0;font-size:18px;">${p.nome || 'Cliente'}</h3><span class="badge-andamento">Em Andamento</span></div>
                <div class="linha-detalhe"><span>Valor Base:</span> <strong>${formatarMoedaBR(e.valor)}</strong></div>
                <div class="linha-detalhe"><span>Taxa Total:</span> <strong>${e.juros || 0}%</strong></div>
                <div class="linha-detalhe"><span>Parcelas:</span> <strong>${e.parcelas}x de ${formatarMoedaBR(e.valorTotal / e.parcelas)}</strong></div>
                <div class="linha-detalhe"><span>Total a Pagar:</span> <strong style="color:var(--cor-azul);">${formatarMoedaBR(e.valorTotal)}</strong></div>
                <div class="linha-detalhe"><span>Data:</span> <strong>${e.data ? e.data.split('-').reverse().join('/') : ''}</strong></div>
                ${botaoWpModal}
            `;
            document.getElementById('modal-detalhes').classList.add('aberto');
        });
    });
}
function fecharDetalhes() { document.getElementById('modal-detalhes').classList.remove('aberto'); empDetalheId = null; }

function abrirDetalhesVenda(id) {
    vendaDetalheId = id;
    refUsuario(`vendas/${pessoaAtualUid}/${id}`).once('value', s => {
        if (!s.exists()) return; const v = s.val();
        refUsuario('pessoas/' + pessoaAtualUid).once('value', ps => {
            const p = ps.val() || {}; let pago = 0, htmlP = '';
            if (v.parcelasDetalhes) v.parcelasDetalhes.forEach(x => { if (x.paga) pago += Number(x.valor || 0); htmlP += `<div class="parcela-chip ${x.paga ? 'paga' : 'pendente'}" onclick="alternarParcelaVenda('${id}', ${x.numero - 1})">${x.numero}ª: ${formatarMoedaBR(x.valor)}<br><small>${x.paga ? 'Paga' : 'Pendente'}</small></div>`; });
            const foto = (v.foto && v.foto.startsWith('http')) ? v.foto : 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=300';
            
            let botaoWpModal = p.telefone ? `<button class="btn-whatsapp" onclick="enviarCobrancaWhatsApp('${p.nome} (Produto: ${v.produto})', ${v.custo}, '${v.data}', 0, ${v.parcelas}, ${v.valorTotal}, '${p.telefone}')" style="margin-top:10px; width:100%; justify-content:center;"><i class="bi bi-whatsapp"></i> Enviar Resumo Venda WhatsApp</button>` : '';

            document.getElementById('conteudo-detalhes-venda').innerHTML = `
                <div style="text-align:center;margin-bottom:14px;"><img src="${foto}" style="width:100px;height:100px;object-fit:cover;border-radius:12px;border:1px solid var(--cor-borda);"><h3 style="margin-top:8px;font-size:18px;">${v.produto}</h3><span class="badge-andamento">Cliente: ${p.nome || 'Cliente'}</span></div>
                <div class="linha-detalhe"><span>Preço de Custo:</span> <strong>${formatarMoedaBR(v.custo)}</strong></div>
                <div class="linha-detalhe"><span>Lucro:</span> <strong style="color:var(--cor-verde);">${formatarMoedaBR(v.lucro)}</strong></div>
                <div class="linha-detalhe"><span>Preço Venda:</span> <strong style="color:var(--cor-azul);">${formatarMoedaBR(v.valorTotal)}</strong></div>
                <div class="linha-detalhe"><span>Já Pago:</span> <strong style="color:var(--cor-verde);">${formatarMoedaBR(pago)}</strong></div>
                <div style="font-size:12px;color:var(--texto-claro);margin:10px 0 4px 0;">Clique nas parcelas para pagar:</div>
                <div class="parcelas-grid-inline">${htmlP}</div>
                ${botaoWpModal}
            `;
            document.getElementById('modal-detalhes-venda').classList.add('aberto');
        });
    });
}
function fecharDetalhesVenda() { document.getElementById('modal-detalhes-venda').classList.remove('aberto'); vendaDetalheId = null; }

function editarSelecionado() {
    if (!empDetalheId) return;
    refUsuario(`emprestimos/${pessoaAtualUid}/${empDetalheId}`).once('value', s => {
        if (!s.exists()) return; const e = s.val(); fecharDetalhes();
        document.getElementById('editando-id').value = empDetalheId;
        document.getElementById('valor').value = e.valor.toFixed(2).replace('.', ',');
        document.getElementById('juros').value = e.juros;
        document.getElementById('parcelas').value = e.parcelas;
        document.getElementById('data').value = e.data;
        document.getElementById('titulo-form').innerHTML = '<i class="bi bi-pencil-fill"></i> Editar Investimento';
        document.getElementById('btn-salvar').style.display = 'none';
        document.getElementById('btn-atualizar').style.display = 'inline-flex';
        document.getElementById('btn-cancelar').style.display = 'inline-flex';
    });
}
function editarVendaSelecionada() {
    if (!vendaDetalheId) return;
    refUsuario(`vendas/${pessoaAtualUid}/${vendaDetalheId}`).once('value', s => {
        if (!s.exists()) return; const v = s.val(); fecharDetalhesVenda();
        document.getElementById('editando-venda-id').value = vendaDetalheId;
        document.getElementById('venda-produto').value = v.produto || '';
        document.getElementById('venda-custo').value = (v.custo || 0).toFixed(2).replace('.', ',');
        document.getElementById('venda-valor').value = (v.valorTotal || 0).toFixed(2).replace('.', ',');
        document.getElementById('venda-parcelas').value = v.parcelas || 1;
        document.getElementById('venda-data').value = v.data || '';
        document.getElementById('venda-foto').value = v.foto || '';
        document.getElementById('titulo-form-venda').innerHTML = '<i class="bi bi-pencil-fill"></i> Editar Venda';
        document.getElementById('btn-salvar-venda').style.display = 'none';
        document.getElementById('btn-atualizar-venda').style.display = 'inline-flex';
        document.getElementById('btn-cancelar-venda').style.display = 'inline-flex';
        alternarSubAba('vendas');
    });
}
function excluirSelecionado() { if (empDetalheId && confirm('Deseja excluir?')) refUsuario(`emprestimos/${pessoaAtualUid}/${empDetalheId}`).remove().then(() => { fecharDetalhes(); notificar('Excluído com sucesso.', 'aviso'); }); }
function excluirVendaSelecionada() { if (vendaDetalheId && confirm('Deseja excluir?')) refUsuario(`vendas/${pessoaAtualUid}/${vendaDetalheId}`).remove().then(() => { fecharDetalhesVenda(); notificar('Excluído com sucesso.', 'aviso'); }); }

function limparForm() { document.getElementById('valor').value = ''; document.getElementById('juros').value = ''; document.getElementById('parcelas').value = ''; document.getElementById('editando-id').value = ''; document.getElementById('titulo-form').innerHTML = '<i class="bi bi-plus-circle-fill"></i> Novo Investimento'; document.getElementById('btn-salvar').style.display = 'inline-flex'; document.getElementById('btn-atualizar').style.display = 'none'; document.getElementById('btn-cancelar').style.display = 'none'; }
function limparFormVenda() { document.getElementById('venda-produto').value = ''; document.getElementById('venda-custo').value = ''; document.getElementById('venda-valor').value = ''; document.getElementById('venda-parcelas').value = ''; document.getElementById('venda-foto').value = ''; document.getElementById('editando-venda-id').value = ''; document.getElementById('titulo-form-venda').innerHTML = '<i class="bi bi-bag-plus-fill"></i> Nova Venda de Produto'; document.getElementById('btn-salvar-venda').style.display = 'inline-flex'; document.getElementById('btn-atualizar-venda').style.display = 'none'; document.getElementById('btn-cancelar-venda').style.display = 'none'; }

function verificarEReiniciarMesCaixinhas() {
    const mesAtual = new Date().getMonth() + '-' + new Date().getFullYear();
    refUsuario('configuracao/mesCaixinhas').once('value', snap => {
        const mesSalvo = snap.val();
        if (mesSalvo && mesSalvo !== mesAtual) {
            refUsuario('caixinhas').once('value', cSnap => {
                if (cSnap.exists()) { cSnap.forEach(doc => { refUsuario(`caixinhas/${doc.key}`).update({ saldo: 0 }); }); }
            });
            notificar('Novo mês iniciado! Caixinhas reiniciadas automaticamente.', 'aviso');
        }
        refUsuario('configuracao/mesCaixinhas').set(mesAtual);
    });
}

function carregarCaixinhas() {
    const container = document.getElementById('lista-caixinhas');
    const elTotal = document.getElementById('caixinhas-total-geral');
    if (!container) return;
    refUsuario('caixinhas').on('value', snap => {
        if (!snap.exists()) { container.innerHTML = '<div class="vazio">Nenhuma caixinha criada.</div>'; if(elTotal)elTotal.textContent='R$ 0,00'; return; }
        let total = 0; container.innerHTML = '';
        snap.forEach(d => {
            const c = d.val(); const id = d.key; const saldo = Number(c.saldo || 0); total += saldo;
            container.innerHTML += `
                <div class="card-caixinha">
                    <div class="caixinha-topo">
                        <div class="caixinha-titulo-box"><div class="caixinha-icone"><i class="bi bi-piggy-bank-fill"></i></div><span class="caixinha-nome">${c.nome}</span></div>
                        <button class="btn-opcoes-emp" onclick="refUsuario('caixinhas/${id}').remove()" title="Excluir"><i class="bi bi-trash-fill" style="color:var(--cor-vermelho);font-size:13px;"></i></button>
                    </div>
                    <div class="caixinha-saldo">${formatarMoedaBR(saldo)}</div>
                    <div class="caixinha-acoes">
                        <button class="btn-caixinha-guardar" onclick="abrirModalMovimentar('${id}', '${c.nome}', 'guardar')"><i class="bi bi-plus-circle"></i> Guardar</button>
                        <button class="btn-caixinha-resgatar" onclick="abrirModalMovimentar('${id}', '${c.nome}', 'resgatar')"><i class="bi bi-dash-circle"></i> Retirar</button>
                    </div>
                </div>`;
        });
        if (elTotal) elTotal.textContent = formatarMoedaBR(total);
    });
}
function abrirModalCaixinha() { document.getElementById('modal-caixinha-titulo').textContent = 'Nova Caixinha'; document.getElementById('caixinha-nome').value = ''; document.getElementById('caixinha-meta').value = ''; document.getElementById('modal-caixinha').classList.add('aberto'); }
function fecharModalCaixinha() { document.getElementById('modal-caixinha').classList.remove('aberto'); }
function salvarCaixinha() {
    const nome = document.getElementById('caixinha-nome').value.trim();
    const inicial = converterMoedaParaFloat(document.getElementById('caixinha-meta').value);
    if (!nome) { notificar('Digite o nome da caixinha.', 'aviso'); return; }
    const r = refUsuario('caixinhas').push();
    r.set({ id: r.key, nome, saldo: inicial, criadaEm: new Date().toISOString() }).then(() => { fecharModalCaixinha(); notificar('Caixinha criada com sucesso!'); });
}
function abrirModalMovimentar(id, nome, tipo) {
    document.getElementById('mov-caixinha-id').value = id; document.getElementById('mov-caixinha-tipo').value = tipo;
    document.getElementById('mov-caixinha-nome').textContent = `Caixinha: ${nome}`; document.getElementById('mov-caixinha-valor').value = '';
    document.getElementById('mov-caixinha-titulo').textContent = tipo === 'guardar' ? 'Guardar Salário / Valor' : 'Debitar Gasto';
    document.getElementById('modal-movimentar-caixinha').classList.add('aberto');
}
function fecharModalMovimentar() { document.getElementById('modal-movimentar-caixinha').classList.remove('aberto'); }
function confirmarMovimentacaoCaixinha() {
    const id = document.getElementById('mov-caixinha-id').value;
    const tipo = document.getElementById('mov-caixinha-tipo').value;
    const valor = converterMoedaParaFloat(document.getElementById('mov-caixinha-valor').value);
    if (!valor || valor <= 0) { notificar('Valor inválido.', 'aviso'); return; }
    const sRef = refUsuario(`caixinhas/${id}/saldo`);
    sRef.once('value', snap => {
        let atual = Number(snap.val() || 0);
        let novo = tipo === 'guardar' ? atual + valor : Math.max(0, atual - valor);
        sRef.set(novo).then(() => { fecharModalMovimentar(); notificar(tipo === 'guardar' ? 'Valor guardado com sucesso!' : 'Gasto debitado da caixinha!'); });
    });
}