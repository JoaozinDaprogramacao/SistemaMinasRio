$(document).ready(function () {

    // input-zeravel: foca limpa o 0, blur restaura se vazio
    $(document).on('focus', '.input-zeravel', function () {
        if ($(this).val() == '0') $(this).val('');
    });
    $(document).on('blur', '.input-zeravel', function () {
        if ($(this).val().trim() == '') {
            $(this).val('0');
            totalizar();
        }
    });

    $('#modalBaixar').on('hidden.bs.modal', function () {
        limparModalBaixar();
    });

    $('#modalForm').on('hidden.bs.modal', function () {
        $('#div-banco').addClass('d-none');
        limparCampos();
    });

    // Inicializa daterangepicker se disponível
    function initDatePicker() {
        var start = moment(dataInicialPadrao);
        var end = moment(dataFinalPadrao);

        function cb(start, end) {
            $('#reportrange span').html(start.format('DD/MM/YYYY') + ' - ' + end.format('DD/MM/YYYY'));
            $('#dataInicial').val(start.format('YYYY-MM-DD'));
            $('#dataFinal').val(end.format('YYYY-MM-DD'));
            if (typeof buscar === "function") buscar();
        }

        $('#reportrange').daterangepicker({
            startDate: start, endDate: end, opens: 'left',
            locale: {
                format: 'DD/MM/YYYY', applyLabel: "Aplicar", cancelLabel: "Cancelar",
                customRangeLabel: "Personalizado",
                daysOfWeek: ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"],
                monthNames: ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"]
            },
            ranges: {
                'Hoje': [moment(), moment()],
                'Ontem': [moment().subtract(1, 'days'), moment().subtract(1, 'days')],
                'Últimos 7 Dias': [moment().subtract(6, 'days'), moment()],
                'Este Mês': [moment().startOf('month'), moment().endOf('month')],
                'Mês Passado': [moment().subtract(1, 'month').startOf('month'), moment().subtract(1, 'month').endOf('month')]
            }
        }, cb);

        cb(start, end);
    }

    if (typeof $.fn.daterangepicker === 'function') {
        initDatePicker();
    }
});

// =============================================
// PERÍODO E BUSCA
// =============================================

function alteracaoManualData() {
    document.getElementById('select_periodo').value = "";
    buscar();
}

function definirPeriodo(valor) {
    if (valor === "") return;
    const hoje = new Date();
    let dataIni = new Date(), dataFim = new Date();

    if (valor === 'hoje') {
        dataIni = dataFim = hoje;
    } else if (valor === 'mes') {
        dataIni = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
        dataFim = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
    } else if (valor === 'mes_passado') {
        dataIni = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
        dataFim = new Date(hoje.getFullYear(), hoje.getMonth(), 0);
    } else if (valor === 'ano') {
        dataIni = new Date(hoje.getFullYear(), 0, 1);
        dataFim = new Date(hoje.getFullYear(), 11, 31);
    }

    const f = (d) => {
        const mes = ("0" + (d.getMonth() + 1)).slice(-2);
        const dia = ("0" + d.getDate()).slice(-2);
        return d.getFullYear() + "-" + mes + "-" + dia;
    };

    document.getElementById('dataInicial').value = f(dataIni);
    document.getElementById('dataFinal').value = f(dataFim);
    buscar();
}

function buscar() {
    // Card clicado (Vencidas / A Vencer / Pagas / Todas) filtra a lista
    var filtro = $('#tipo_data_filtro').val() || '';
    if (filtro === 'Todas') filtro = '';
    listarPagar({
        p1: filtro,
        p2: $('#dataInicial').val(),
        p3: $('#dataFinal').val(),
        p4: $('#filtrar_por').val() || 'vencimento',
        p5: $('#atacadista').val(),
        p6: $('#formaPGTO').val(),
        p7: $('#funcionario_filtro').val(),
        p8: $('#categoria_filtro').val(),
        p9: $('#centro_filtro').val(),
        p10: $('#status_filtro').val()
    });
}

function listarPagar(filtros) {
    $.ajax({
        url: 'paginas/' + pag + "/listar.php",
        method: 'POST',
        data: filtros,
        dataType: "html",
        success: function (result) {
            $("#listar").html(result);
            // A tabela é redesenhada com todos os checkboxes desmarcados: descarta a seleção anterior
            gravarIds([]);
            $('#selecionar-todos').prop('checked', false);
        }
    });
}

function tipoData(tipo) {
    $('#tipo_data').val(tipo);
    buscar();
}

// =============================================
// SELEÇÃO MÚLTIPLA
// =============================================

// O campo oculto #ids guarda a seleção no formato "1-2-3-".
// Estas duas funções são o único ponto que lê/escreve esse formato.
function lerIds() {
    return ($('#ids').val() || "").split("-").filter(v => v !== "");
}

function gravarIds(lista) {
    // Set: impede que o mesmo título entre duas vezes e seja somado em dobro
    var unicos = [...new Set(lista)];
    $('#ids').val(unicos.length ? unicos.join("-") + "-" : "");
    if (unicos.length) {
        $('#btn-deletar, #btn-baixar').show();
    } else {
        $('#btn-deletar, #btn-baixar').hide();
    }
}

function selecionar(id) {
    id = String(id);
    var lista = lerIds();
    if ($('#seletor-' + id).is(":checked")) {
        lista.push(id);
    } else {
        lista = lista.filter(v => v !== id);
        $('#selecionar-todos').prop('checked', false);
    }
    gravarIds(lista);
}

function selecionarTodos(master) {
    var linhas;
    if ($.fn.DataTable.isDataTable('#tabela')) {
        linhas = $('#tabela').DataTable().rows({ search: 'applied' }).nodes();
    } else {
        linhas = $('#tabela tbody tr');
    }

    var lista = [];
    $(linhas).find('input[type="checkbox"][id^="seletor-"]').each(function () {
        // Títulos já pagos não entram na seleção: não podem ser baixados e
        // inflavam a quantidade exibida no modal de baixa em massa.
        if (master.checked && $(this).data('pago') === 'Sim') {
            this.checked = false;
            return;
        }
        this.checked = master.checked;
        if (master.checked) {
            lista.push(this.id.replace('seletor-', ''));
        }
    });

    gravarIds(lista);
}

function deletarSel() {
    var ids = $('#ids').val();
    var id = ids.split("-");
    for (var i = 0; i < id.length - 1; i++) {
        excluirMultiplos(id[i]);
    }
    setTimeout(() => { buscar(); limparCampos(); }, 1000);
}

function valorBaixar() {
    var ids = $('#ids').val();

    // Zera antes de consultar para não deixar na tela o valor da seleção anterior
    $("#total_contas").html('...');
    $('#qtd_contas_massa').text('...');

    $.ajax({
        url: 'paginas/' + pag + "/valor_baixar.php",
        method: 'POST',
        data: { ids },
        dataType: "json",
        success: function (result) {
            // Quantidade e valor vêm da mesma contagem do servidor (só os títulos
            // realmente baixáveis), então não têm como divergir entre si.
            $("#total_contas").html('R$ ' + result.total);
            $('#qtd_contas_massa').text(result.qtd);
        },
        error: function () {
            $("#total_contas").html('R$ 0,00');
            $('#qtd_contas_massa').text('0');
        }
    });
}

function abrirModalBaixaMassa() {
    var ids = $('#ids').val();

    $('#ids-baixar-massa').val(ids);
    $('#data-baixar-massa').val(new Date().toISOString().slice(0, 10));
    $('#forma-baixar-massa').prop('selectedIndex', 0);
    $('#banco-baixar-massa').prop('selectedIndex', 0);
    $('#operacao-baixar-massa').val('');
    $('#obs-baixar-massa').val('');
    $('#mensagem-baixar-massa').removeClass('text-danger text-success').text('');

    valorBaixar();
    $('#modalBaixarMassa').modal('show');
}

$(document).on('submit', '#form-baixar-massa', function (e) {
    e.preventDefault();
    $('#mensagem-baixar-massa').removeClass('text-danger text-success').text('Processando...');

    $.ajax({
        url: 'paginas/' + pag + "/baixar_multiplas.php",
        type: 'POST',
        data: $(this).serialize(),
        success: function (mensagem) {
            if (mensagem.trim() == "Baixado com Sucesso") {
                $('#mensagem-baixar-massa').addClass('text-success').text(mensagem);
                setTimeout(() => {
                    $('#btn-fechar-baixar-massa').click();
                    buscar();
                    limparCampos();
                }, 600);
            } else {
                $('#mensagem-baixar-massa').addClass('text-danger').text(mensagem);
            }
        },
        error: function () {
            $('#mensagem-baixar-massa').addClass('text-danger').text('Erro ao conectar com o servidor.');
        }
    });
});

// =============================================
// MODAIS AUXILIARES
// =============================================

function parcelar(id, valor, nome) {
    $('#id-parcelar').val(id);
    $('#valor-parcelar').val(valor);
    $('#qtd-parcelar').val('');
    $('#nome-parcelar').text(nome);
    $('#nome-input-parcelar').val(nome);
    $('#modalParcelar').modal('show');
    $('#mensagem-parcelar').text('');
}

function mostrar(descricao, valor, pessoa, vencimento, data_pgto, nome_pgto, frequencia, obs, arquivo, multa, juros, desconto, taxa, total, usu_lanc, usu_pgto, pago, arq) {
    if (data_pgto == "") data_pgto = 'Pendente';
    $('#titulo_dados').text(descricao);
    $('#valor_dados').text(valor);
    $('#cliente_dados').text(pessoa);
    $('#vencimento_dados').text(vencimento);
    $('#data_pgto_dados').text(data_pgto);
    $('#frequencia_dados').text(frequencia);
    $('#obs_dados').text(obs);
    $('#multa_dados').text(multa);
    $('#juros_dados').text(juros);
    $('#desconto_dados').text(desconto);
    $('#taxa_dados').text(taxa);
    $('#total_dados').text(total);
    $('#usu_lanc_dados').text(usu_lanc);
    $('#usu_pgto_dados').text(usu_pgto);
    $('#pago_dados').text(pago);
    $('#target_dados').attr("src", "images/contas/" + arquivo);
    $('#modalDados').modal('show');
}

function mostrarResiduos(id) {
    $.ajax({
        url: 'paginas/' + pag + "/listar-residuos.php",
        method: 'POST',
        data: { id },
        dataType: "html",
        success: function (result) { $("#listar-residuos").html(result); }
    });
    $('#modalResiduos').modal('show');
}

function arquivo(id, nome) {
    $('#id-arquivo').val(id);
    $('#nome-arquivo').text(nome);
    $('#modalArquivos').modal('show');
    $('#mensagem-arquivo').text('');
    $('#arquivo_conta').val('');
    listarArquivos();
}

function editar(id, descricao, valor, fornecedor, funcionario, vencimento, data_pgto, forma_pgto, frequencia, obs, arquivo, categoria, centro, pago) {
    $('#mensagem').text('');
    $('#titulo_inserir').text('Editar Registro');
    $('#id').val(id);
    $('#descricao').val(descricao);
    $('#valor').val(valor);
    if ($('#fornecedor').length) $('#fornecedor').val(fornecedor).change();
    if ($('#funcionario').length) $('#funcionario').val(funcionario).change();
    $('#vencimento').val(vencimento);
    $('#data_pgto').val(data_pgto);
    if ($('#forma_pgto').length) $('#forma_pgto').val(forma_pgto).change();
    $('#frequencia').val(frequencia).change();
    $('#obs').val(obs);
    $('#target').attr('src', 'images/contas/' + arquivo);
    if ($('#categoria_pagar').length) $('#categoria_pagar').val(categoria || '').change();
    $('#centro_custo').val(centro || '');
    // Conta já paga: a data de pagamento é gerida pela baixa
    $('#data_pgto').val('').prop('disabled', pago && pago !== 'Não');
    $('#modalForm').modal('show');
}

function limparCampos() {
    $('#id').val('');
    $('#descricao').val('');
    $('#valor').val('');
    $('#vencimento').val('');
    $('#data_pgto').val('');
    $('#obs').val('');
    $('#arquivo').val('');
    $('#target').attr("src", "images/contas/sem-foto.png");
    if ($('#fornecedor').length) $('#fornecedor').val('0').change();
    if ($('#funcionario').length) $('#funcionario').val('0').change();
    if ($('#forma_pgto').length) $('#forma_pgto').prop('selectedIndex', 0).change();
    if ($('#frequencia').length) $('#frequencia').prop('selectedIndex', 0).change();
    if ($('#categoria_pagar').length) $('#categoria_pagar').val('').change();
    $('#centro_custo').val('');
    $('#banco').val('');
    $('#data_pgto').prop('disabled', false);
    $('#ids').val('');
    $('#btn-deletar, #btn-baixar').hide();
    $('#mensagem').text('');
    $('#titulo_inserir').text('Inserir Registro');
}

// =============================================
// EXCLUIR / PARCELAR
// =============================================

function excluir(id) {
    if (!confirm("Deseja realmente excluir este registro?")) return;
    $.ajax({
        url: 'paginas/' + pag + "/excluir.php",
        method: 'POST',
        data: { id },
        success: function (mensagem) {
            if (mensagem.trim() == "Excluído com Sucesso") {
                buscar();
            } else {
                $('#mensagem-excluir').addClass('text-danger').text(mensagem);
            }
        }
    });
}

$("#form-parcelar").submit(function (e) {
    e.preventDefault();
    var formData = new FormData(this);
    $.ajax({
        url: 'paginas/' + pag + "/parcelar.php",
        type: 'POST',
        data: formData,
        cache: false, contentType: false, processData: false,
        success: function (mensagem) {
            if (mensagem.trim() == "Parcelado com Sucesso") {
                $('#btn-fechar-parcelar').click();
                buscar();
            } else {
                $('#mensagem-parcelar').addClass('text-danger').text(mensagem);
            }
        }
    });
});

// =============================================
// RELATÓRIO (PDF)
// =============================================

$(document).on('click', '#relatorio', function (e) {
    e.preventDefault();
    // Mesmos filtros da lista (inclusive o card clicado)
    var card = $('#tipo_data_filtro').val() || '';
    if (card === 'Todas') card = '';
    var url = 'rel/pagar_class.php?' + $.param({
        card: card,
        dataInicial: $('#dataInicial').val(),
        dataFinal: $('#dataFinal').val(),
        tipo_data: $('#filtrar_por').val() || 'vencimento',
        fornecedor: $('#atacadista').val(),
        forma_pgto: $('#formaPGTO').val(),
        funcionario: $('#funcionario_filtro').val(),
        categoria: $('#categoria_filtro').val(),
        centro: $('#centro_filtro').val(),
        status: $('#status_filtro').val()
    });
    window.open(url, '_blank');
});

// =============================================
// ARQUIVOS
// =============================================

function carregarImg() {
    var target = document.getElementById('target');
    var file = document.querySelector("#arquivo").files[0];
    if (!file) return;
    var reader = new FileReader();
    var ext = file.name.split('.').pop().toLowerCase();
    var icones = {
        'pdf': 'pdf.png', 'rar': 'rar.png', 'zip': 'rar.png',
        'doc': 'word.png', 'docx': 'word.png', 'txt': 'word.png',
        'xlsx': 'excel.png', 'xlsm': 'excel.png', 'xls': 'excel.png', 'xml': 'xml.png'
    };
    if (icones[ext]) { $('#target').attr('src', "images/" + icones[ext]); }
    else {
        reader.onloadend = function () { target.src = reader.result; };
        reader.readAsDataURL(file);
    }
}

function carregarImgArquivos() {
    var target = document.getElementById('target-arquivos');
    var file = document.querySelector("#arquivo_conta").files[0];
    if (!file) return;
    var reader = new FileReader();
    var ext = file.name.split('.').pop().toLowerCase();
    var icones = {
        'pdf': 'pdf.png', 'rar': 'rar.png', 'zip': 'rar.png',
        'doc': 'word.png', 'docx': 'word.png', 'txt': 'word.png',
        'xlsx': 'excel.png', 'xlsm': 'excel.png', 'xls': 'excel.png', 'xml': 'xml.png'
    };
    if (icones[ext]) { $('#target-arquivos').attr('src', "images/" + icones[ext]); }
    else {
        reader.onloadend = function () { target.src = reader.result; };
        reader.readAsDataURL(file);
    }
}

$("#form-arquivos").submit(function (e) {
    e.preventDefault();
    var formData = new FormData(this);
    $.ajax({
        url: 'paginas/' + pag + "/arquivos.php",
        type: 'POST',
        data: formData,
        cache: false, contentType: false, processData: false,
        success: function (mensagem) {
            if (mensagem.trim() == "Inserido com Sucesso") {
                $('#nome-arq').val('');
                $('#arquivo_conta').val('');
                $('#target-arquivos').attr('src', 'images/arquivos/sem-foto.png');
                listarArquivos();
            } else {
                $('#mensagem-arquivo').addClass('text-danger').text(mensagem);
            }
        }
    });
});

function listarArquivos() {
    var id = $('#id-arquivo').val();
    $.ajax({
        url: 'paginas/' + pag + "/listar-arquivos.php",
        method: 'POST',
        data: { id },
        success: function (result) { $("#listar-arquivos").html(result); }
    });
}

// =============================================
// CÁLCULOS E LAYOUT DO PAINEL (BAIXAR)
// =============================================

function getFloatValue(elementId) {
    let element = document.getElementById(elementId);
    if (!element) return 0;
    let val = String(element.value || "").trim();
    if (!val) return 0;
    if (val.indexOf(',') === -1) return parseFloat(val) || 0;
    return parseFloat(val.replace(/\./g, '').replace(',', '.')) || 0;
}

// =============================================
// AJUSTES DA BAIXA — multa, juros, acréscimo e desconto
// Regra pedida pelo cliente: todo ajuste é comunicado ao usuário, em qualquer
// valor, e valor impossível não passa — o Confirmar sai do ar até ser corrigido.
// =============================================

// Valor do banco ("2.60") para o campo no formato BR ("2,60")
function formatarBR(v) {
    const n = parseFloat(v) || 0;
    return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function moeda(v) {
    return "R$ " + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Arredonda para centavo antes de comparar, senão dízima dispara alerta à toa
function centavos(v) {
    return Math.round(v * 100) / 100;
}

// Situação dos ajustes em relação ao que há para pagar no título.
function estadoAjustes() {
    const original  = centavos(getFloatValue('valor-original-baixar'));
    const multa     = centavos(getFloatValue('valor-multa'));
    const juros     = centavos(getFloatValue('valor-juros'));
    const acrescimo = centavos(getFloatValue('valor-acrescimo'));
    const desconto  = centavos(getFloatValue('valor-desconto'));

    const acrescimos = centavos(multa + juros + acrescimo);
    const bruto      = centavos(original + acrescimos);
    const excedente  = centavos(desconto - bruto);

    // Campo negativo é erro de digitação: acréscimo que subtrai e desconto que
    // soma não existem — o sinal já está no rótulo de cada campo.
    const negativos = [];
    if (multa     < 0) negativos.push('multa');
    if (juros     < 0) negativos.push('juros');
    if (acrescimo < 0) negativos.push('acréscimo');
    if (desconto  < 0) negativos.push('desconto');

    return {
        original: original,
        multa: multa,
        juros: juros,
        acrescimo: acrescimo,
        desconto: desconto,
        acrescimos: acrescimos,
        bruto: bruto,
        liquido: centavos(bruto - desconto),
        excedente: excedente,
        negativos: negativos,
        // Impossível: nenhuma baixa real corresponde a isso — campo negativo, ou
        // desconto maior do que a dívida inteira.
        impossivel: (negativos.length > 0 || excedente > 0),
        temAjuste: (acrescimos !== 0 || desconto !== 0)
    };
}

// "Título R$ 1.000,00 + juros R$ 5,00 − desconto R$ 100,00 = R$ 905,00"
function resumoAjustes(est) {
    let txt = 'Título ' + moeda(est.original);
    if (est.multa     !== 0) txt += ' + multa ' + moeda(est.multa);
    if (est.juros     !== 0) txt += ' + juros ' + moeda(est.juros);
    if (est.acrescimo !== 0) txt += ' + acréscimo ' + moeda(est.acrescimo);
    if (est.desconto  !== 0) txt += ' − desconto ' + moeda(est.desconto);
    return txt + ' = <b>' + moeda(est.liquido < 0 ? 0 : est.liquido) + '</b>';
}

function mancheteAjustes(est) {
    const partes = [];
    if (est.acrescimos > 0) partes.push('acréscimo de <b>' + moeda(est.acrescimos) + '</b>');
    if (est.desconto   > 0) partes.push('desconto de <b>' + moeda(est.desconto) + '</b>');
    return partes.join(' e ');
}

function travarConfirmar(travado, motivo) {
    const btn = document.getElementById('btn-confirmar-baixar');
    if (!btn) return;
    btn.disabled = travado;
    btn.title = travado ? motivo : '';
}

function avisarAjustes() {
    const box = document.getElementById('alerta-desconto');
    if (!box) return;

    const est = estadoAjustes();

    if (est.impossivel) {
        let motivo;
        if (est.negativos.length > 0) {
            motivo = 'O campo de ' + est.negativos.join(', ') + ' está negativo. Informe apenas valores ' +
                     'positivos: multa, juros e acréscimo somam, o desconto subtrai.';
        } else {
            motivo = 'O desconto de <b>' + moeda(est.desconto) + '</b> supera em <b>' + moeda(est.excedente) +
                     '</b> tudo o que há para pagar no título (' + moeda(est.bruto) + '). ' +
                     'No máximo o desconto pode zerar o título.';
        }
        box.className = 'alert alert-danger py-2 px-3 mb-3';
        box.innerHTML =
            '<div class="fw-bold mb-1"><i class="fa fa-ban me-1"></i>Valor impossível — baixa bloqueada</div>' +
            '<div class="small">' + motivo + '</div>';
        travarConfirmar(true, 'Corrija o valor destacado no alerta para concluir a baixa');
        return;
    }

    travarConfirmar(false, '');

    if (est.desconto > 0 && est.bruto > 0 && est.excedente === 0) {
        // Desconto igual ao total: legítimo (dívida perdoada), mas nunca silencioso.
        box.className = 'alert alert-warning py-2 px-3 mb-3';
        box.innerHTML =
            '<div class="fw-bold mb-1"><i class="fa fa-exclamation-triangle me-1"></i>O desconto zera o título</div>' +
            '<div class="small">' + resumoAjustes(est) + ' — nada será pago.</div>';
        return;
    }

    if (est.temAjuste) {
        // Qualquer acréscimo ou desconto, em qualquer valor, aparece aqui.
        box.className = 'alert alert-info py-2 px-3 mb-3';
        box.innerHTML =
            '<div class="fw-bold mb-1"><i class="fa fa-info-circle me-1"></i>Baixa com ' + mancheteAjustes(est) + '</div>' +
            '<div class="small">' + resumoAjustes(est) + '</div>';
        return;
    }

    box.className = 'd-none mb-3';
    box.innerHTML = '';
}

function totalizar() {
    const est = estadoAjustes();

    let subtotalLiquido = est.liquido;
    if (subtotalLiquido < 0) subtotalLiquido = 0;

    let subtotalInput = document.getElementById('subtotal');
    if (subtotalInput) {
        subtotalInput.value = subtotalLiquido.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    avisarAjustes();
    totalizarPagamentos();
}

function totalizarPagamentos() {
    let totalPago = 0;
    const linhas = document.querySelectorAll("#linha-container-pagamento .linha-pagamento");

    linhas.forEach(linha => {
        const valorInput = linha.querySelector(".valor_pagamento");
        if (valorInput && valorInput.value) {
            let v = parseFloat(String(valorInput.value).replace(/\./g, '').replace(',', '.')) || 0;
            totalPago += v;
        }
    });

    totalPago = Math.round(totalPago * 100) / 100;

    let lblTotal = document.getElementById('lbl-total-recebido');
    if (lblTotal) {
        lblTotal.textContent = "R$ " + totalPago.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    let subtotalStr = (document.getElementById('subtotal') || {}).value || "0";
    let subtotalLiquido = Math.round((parseFloat(String(subtotalStr).replace(/\./g, '').replace(',', '.')) || 0) * 100) / 100;

    let statusLabel = document.getElementById('lbl-status-conta');
    if (!statusLabel) return;

    let diferenca = Math.round((totalPago - subtotalLiquido) * 100) / 100;

    if (totalPago === 0) {
        statusLabel.textContent = "Aguardando...";
        statusLabel.className = "fs-4 fw-bold text-muted";
    } else if (diferenca < 0) {
        statusLabel.className = "fs-4 fw-bold text-danger";
        statusLabel.textContent = "Falta: R$ " + Math.abs(diferenca).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    } else if (diferenca > 0) {
        statusLabel.className = "fs-4 fw-bold text-primary";
        statusLabel.textContent = "Troco: R$ " + diferenca.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    } else {
        statusLabel.className = "fs-4 fw-bold text-success";
        statusLabel.textContent = "Valor Exato ✓";
    }
}

function mascaraMoedaInput(input) {
    if (!input.value) return;
    let valor = input.value.replace(/\D/g, '');
    if (valor === "") { input.value = ""; return; }
    valor = (parseFloat(valor) / 100).toFixed(2);
    valor = valor.replace('.', ',');
    valor = valor.replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1.');
    input.value = valor;
}

document.addEventListener('input', function (e) {
    if (e.target.classList.contains('input-zeravel') || e.target.classList.contains('valor_pagamento')) {
        mascaraMoedaInput(e.target);
        // totalizar() e não totalizarPagamentos(): colar com o mouse dispara só o
        // evento input (sem keyup), e o alerta de ajustes precisa repintar também.
        totalizar();
    }
}, false);

// =============================================
// LINHAS DE PAGAMENTO DINÂMICAS
// =============================================

document.addEventListener("DOMContentLoaded", () => {
    addNewPagamentoLine();
});

function addNewPagamentoLine() {
    const template  = document.getElementById("linha-template-pagamento");
    const container = document.getElementById("linha-container-pagamento");
    if (!template || !container) return;

    const newLine = template.cloneNode(true);
    newLine.style.display = "flex";
    newLine.id = "";

    newLine.querySelectorAll('input[type="text"]').forEach(input => input.value = "");
    newLine.querySelectorAll('select').forEach(select => select.selectedIndex = 0);

    container.appendChild(newLine);
}

function handlePagamentoInput(input) {
    const linha     = input.closest(".linha-pagamento");
    const container = document.getElementById("linha-container-pagamento");

    if (finLinhaCompleta(linha) && linha === container.lastElementChild) {
        addNewPagamentoLine();
    }
}

function limparModalBaixar() {
    $('#id-baixar').val('');
    $('#pessoa-baixar').val('');
    $('#fornecedor-baixar').val('');
    $('#fat-baixar').val('');
    $('#romaneio-baixar').val('');
    $('#valor-original-baixar').val('');
    $('#vencimento-baixar').val('');
    $('#valor-multa').val('0');
    $('#valor-juros').val('0');
    $('#valor-desconto').val('0');
    $('#valor-acrescimo').val('0');
    $('#subtotal').val('');
    $('#lbl-status-conta').text('-');
    $('#lbl-total-recebido').text('R$ 0,00');
    $('#mensagem-baixar').text('');
    $('#obs-baixar').val('');
    $('#secao-romaneio-baixar').hide();
    $('#secao-conta-baixar').hide();

    $('#alerta-desconto').attr('class', 'd-none mb-3').empty();
    $('#btn-confirmar-baixar').prop('disabled', false).attr('title', '');

    $('#linha-container-pagamento').empty();
    addNewPagamentoLine();
}

// =============================================
// ABRIR MODAL BAIXAR
// =============================================

function baixar(id, descricao, valor, vencimento, pessoa, forma_padrao, status_pagamento, id_romaneio, referencia, data_fat) {
    limparModalBaixar();

    const ehRomaneio = (referencia === 'romaneio_compra');

    $('#id-baixar').val(id);
    $('#descricao-baixar').text(descricao);

    let valorFloat = parseFloat(valor) || 0;
    let valorFormatado = valorFloat.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    if (ehRomaneio) {
        $('#secao-romaneio-baixar').show();
        $('#fornecedor-baixar').val(pessoa);
        $('#fat-baixar').val(data_fat || '');
        $('#romaneio-baixar').val(id_romaneio || '—');
        $('#valor-original-baixar').val(valorFormatado);
        $('#vencimento-baixar').val(vencimento);
    } else {
        $('#secao-conta-baixar').show();
        $('#pessoa-baixar').val(pessoa || '—');
        $('#valor-original-baixar').val(valorFormatado);
        $('#vencimento-baixar').val(vencimento);
        // Badge dinâmico com a descrição do tipo de conta
        $('#badge-tipo-conta').html('<i class="fa fa-file-o me-1"></i> ' + (descricao || 'Conta'));
    }

    if (status_pagamento === 'Pago' || status_pagamento === 'Sim' || status_pagamento === 'Parcial') {
        $('#mensagem-baixar').text('Carregando dados do pagamento...');

        $.ajax({
            url: 'paginas/' + pag + "/buscar_baixa.php",
            method: 'POST',
            data: { id: id },
            dataType: "json",
            success: function (dados) {
                $('#mensagem-baixar').text('');
                finInjetarAdiantamentos(dados.adiantamentos);
                finBotaoEstorno(id, dados);
                $('#linha-container-pagamento').empty();
if (dados.pagamentos && dados.pagamentos.length > 0) {
                    dados.pagamentos.forEach((pgto) => {
                        addNewPagamentoLine();
                        let linhas = document.querySelectorAll("#linha-container-pagamento .linha-pagamento");
                        let ultima = linhas[linhas.length - 1];

                        let vPGTO = parseFloat(pgto.valor) || 0;
                        ultima.querySelector(".valor_pagamento").value = vPGTO.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                        ultima.querySelector(".data_pagamento").value  = pgto.data    || '';
                        ultima.querySelector(".forma_pagamento").value = pgto.forma   || '';
                        ultima.querySelector(".banco_pagamento").value = pgto.banco   || '';
                        ultima.querySelector(".operacao_pagamento").value = pgto.operacao || '';
                        if (String(pgto.forma || '').indexOf('adi:') === 0) $(ultima).find(".banco_pagamento").css({ 'pointer-events': 'none', 'opacity': .5 });
                    });
                    addNewPagamentoLine();
                } else {
                    addNewPagamentoLine();
                }

                $('#valor-multa').val(formatarBR(dados.multa));
                $('#valor-juros').val(formatarBR(dados.juros));
                $('#valor-acrescimo').val(formatarBR(dados.acrescimo));
                $('#valor-desconto').val(formatarBR(dados.desconto));
                $('#obs-baixar').val(dados.obs);

                totalizar();
                $('#form-baixar button[type="submit"]').text('Editar Pagamento').removeClass('btn-success').addClass('btn-warning');
                $('#modalBaixar').modal('show');
            },
            error: function () {
                $('#mensagem-baixar').addClass('text-danger').text('Erro ao buscar os dados do pagamento.');
            }
        });

    } else {
        let primeiraLinha = document.querySelector("#linha-container-pagamento .linha-pagamento");
        if (primeiraLinha && forma_padrao && forma_padrao != "0") {
            primeiraLinha.querySelector(".forma_pagamento").value = forma_padrao;
            $(primeiraLinha.querySelector(".forma_pagamento")).trigger('change');
        }
        finCarregarExtrasBaixa(id);
        $('#form-baixar button[type="submit"]').text('Confirmar Pagamento').removeClass('btn-warning').addClass('btn-success');
        $('#modalBaixar').modal('show');
        setTimeout(() => totalizar(), 200);
    }
}

// =============================================
// SUBMIT DO FORM BAIXAR
// =============================================

$(document).on('submit', '#form-baixar', function (e) {
    e.preventDefault();


    // Valor impossível não passa. O botão já fica desabilitado por avisarAjustes();
    // isto cobre Enter no campo e submit disparado por script.
    const est = estadoAjustes();
    if (est.impossivel) {
        avisarAjustes();
        $('#mensagem-baixar').removeClass('text-success').addClass('text-danger')
            .text('Corrija o valor destacado acima para concluir a baixa.');
        document.getElementById('alerta-desconto').scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
    }

    $('#mensagem-baixar').removeClass('text-danger text-success').text('Processando...');

    var formData = new FormData(this);
    $.ajax({
        url: 'paginas/' + pag + "/baixar.php",
        type: 'POST',
        data: formData,
        cache: false, contentType: false, processData: false,
        success: function (mensagem) {
            $('#mensagem-baixar').text('');
            if (mensagem.trim() == "Baixado com Sucesso") {
                $('#btn-fechar-baixar').click();
                buscar();
            } else {
                $('#mensagem-baixar').addClass('text-danger').html(mensagem);
            }
        },
        error: function () {
            $('#mensagem-baixar').addClass('text-danger').text('Erro ao conectar com o servidor.');
        }
    });
});

function marcarTodos() {
    let checkbox = document.getElementById('input-todos');
    var usuario = $('#id_permissoes').val();
    if (checkbox.checked) adicionarPermissoes(usuario);
    else limparPermissoes(usuario);
}
