<?php
// Filtros de Contas a Pagar usados pela tela (pagar/listar.php) e pelo PDF
// (rel/pagar.php), para os dois mostrarem exatamente os mesmos lançamentos.
// Quem inclui já tem $pdo aberto e funcoes/financeiro.php carregado.
//
// $f: card (Vencidas | AVencer | Pagas), dataInicial, dataFinal, tipo_data,
//     fornecedor, forma_pgto, funcionario, categoria, centro, status
//     (aberto | vencido | parcial | pago)
require_once(__DIR__ . "/../categorias_pagar/funcoes.php");

function pagar_filtros($pdo, array $f, $mostrar_registros, $id_usuario)
{
    $dataInicial = fin_data_valida($f['dataInicial'] ?? '') ? $f['dataInicial'] : date('Y-m-01');
    $dataFinal   = fin_data_valida($f['dataFinal'] ?? '') ? $f['dataFinal'] : date('Y-m-t');
    $tipo_data   = in_array($f['tipo_data'] ?? '', ['vencimento', 'data_lanc', 'data_pgto'], true) ? $f['tipo_data'] : 'vencimento';
    $fornecedor  = (int) ($f['fornecedor'] ?? 0);
    $forma_pgto  = (int) ($f['forma_pgto'] ?? 0);
    $funcionario = (int) ($f['funcionario'] ?? 0);
    $categoria   = (int) ($f['categoria'] ?? 0);
    $centro      = (int) ($f['centro'] ?? 0);
    $status      = (string) ($f['status'] ?? '');
    $card        = (string) ($f['card'] ?? '');

    // Normaliza pago vazio/NULL como 'Não' (registros antigos ficaram sem o valor padrão preenchido)
    $pago_norm = "COALESCE(NULLIF(t.pago, ''), 'Não')";

    $w = " WHERE t.$tipo_data >= '$dataInicial' AND t.$tipo_data <= '$dataFinal'";
    if ($mostrar_registros == 'Não') $w .= " AND t.usuario_lanc = '" . (int) $id_usuario . "'";
    if ($fornecedor)  $w .= " AND t.fornecedor = '$fornecedor'";
    if ($forma_pgto)  $w .= " AND t.forma_pgto = '$forma_pgto'";
    if ($funcionario) $w .= " AND t.funcionario = '$funcionario'";
    if ($centro)      $w .= " AND t.centro_custo = '$centro'";

    // A categoria "Produtor Rural" mostra os lançamentos vinculados a um romaneio
    // (id_romaneio preenchido), e não só os que tiverem a categoria marcada.
    if ($categoria) {
        $w .= ($categoria === garantir_categoria_romaneio($pdo))
            ? " AND t.id_romaneio > 0"
            : " AND t.categoria_pagar = '$categoria'";
    }

    if ($status === 'aberto')  $w .= " AND $pago_norm IN ('Não','Parcial')";
    if ($status === 'vencido') $w .= " AND $pago_norm IN ('Não','Parcial') AND t.vencimento < curDate()";
    if ($status === 'parcial') $w .= " AND $pago_norm = 'Parcial'";
    if ($status === 'pago')    $w .= " AND $pago_norm = 'Sim'";

    // Ordenação: vencidas/parcial vencida primeiro, depois a vencer, depois pagas
    $ordem = "ORDER BY CASE
            WHEN $pago_norm IN ('Não','Parcial') AND t.vencimento < curDate() THEN 1
            WHEN $pago_norm IN ('Não','Parcial') AND t.vencimento >= curDate() THEN 2
            ELSE 3 END ASC, t.vencimento ASC";

    // Card clicado: vale só para a lista (os totais dos cards ignoram)
    $w_card = '';
    if ($card === 'Vencidas') {
        $w_card = " AND t.vencimento < curDate() AND $pago_norm IN ('Não','Parcial')";
        $ordem = "ORDER BY t.vencimento ASC";
    } elseif ($card === 'Pagas') {
        $w_card = " AND $pago_norm = 'Sim'";
        $ordem = "ORDER BY t.data_pgto DESC";
    } elseif ($card === 'AVencer') {
        $w_card = " AND t.vencimento >= curDate() AND $pago_norm IN ('Não','Parcial')";
    }

    return [
        'from' => " FROM pagar t LEFT JOIN categorias_pagar cp ON t.categoria_pagar = cp.id LEFT JOIN centros_custo ccu ON ccu.id = t.centro_custo ",
        'select' => ", cp.nome as nome_categoria, ccu.nome as nome_centro",
        'where' => $w,
        'where_card' => $w_card,
        'ordem' => $ordem,
        'pago_norm' => $pago_norm,
        'dataInicial' => $dataInicial,
        'dataFinal' => $dataFinal,
        'tipo_data' => $tipo_data,
        'categoria' => $categoria,
        'status' => $status,
        'card' => $card,
    ];
}
