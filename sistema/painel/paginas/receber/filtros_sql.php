<?php
// Filtros de Contas a Receber usados pela tela (receber/listar.php) e pelo PDF
// (rel/receber.php), para os dois mostrarem exatamente os mesmos lançamentos.
// Quem inclui já tem $pdo aberto e funcoes/financeiro.php carregado.
//
// $f: card (Vencidas | AVencer | Recebidas), dataInicial, dataFinal, tipo_data,
//     cliente, forma_pgto, tipo_conta (nome do plano), categoria, centro,
//     status (aberto | vencido | parcial | pago)
function receber_filtros(array $f, $mostrar_registros, $id_usuario)
{
    $dataInicial = fin_data_valida($f['dataInicial'] ?? '') ? $f['dataInicial'] : date('Y-m-01');
    $dataFinal   = fin_data_valida($f['dataFinal'] ?? '') ? $f['dataFinal'] : date('Y-m-t');
    $tipo_data   = in_array($f['tipo_data'] ?? '', ['vencimento', 'data_lanc', 'data_pgto'], true) ? $f['tipo_data'] : 'vencimento';
    $cliente     = (int) ($f['cliente'] ?? 0);
    $forma       = (int) ($f['forma_pgto'] ?? 0);
    $tipo_conta  = (string) ($f['tipo_conta'] ?? '');
    $categoria   = (int) ($f['categoria'] ?? 0);
    $centro      = (int) ($f['centro'] ?? 0);
    $status      = (string) ($f['status'] ?? '');
    $card        = (string) ($f['card'] ?? '');

    $where = ["t.$tipo_data BETWEEN :ini AND :fim", "COALESCE(t.cancelada, '') <> 'Sim'"];
    $p = [':ini' => $dataInicial, ':fim' => $dataFinal];
    if ($mostrar_registros == 'Não') { $where[] = "t.usuario_lanc = :usu"; $p[':usu'] = (int) $id_usuario; }
    if ($cliente) { $where[] = "t.cliente = :cli"; $p[':cli'] = $cliente; }
    if ($forma) { $where[] = "t.forma_pgto = :forma"; $p[':forma'] = $forma; }
    if ($tipo_conta !== '') { $where[] = "pl.nome = :plano"; $p[':plano'] = $tipo_conta; }
    if ($categoria) { $where[] = "t.categoria_receber = :cat"; $p[':cat'] = $categoria; }
    if ($centro) { $where[] = "t.centro_custo = :cc"; $p[':cc'] = $centro; }
    $pago = "COALESCE(NULLIF(t.pago, ''), 'Não')";
    if ($status === 'aberto') $where[] = "$pago IN ('Não', 'Parcial')";
    if ($status === 'pago') $where[] = "$pago = 'Sim'";
    if ($status === 'parcial') $where[] = "$pago = 'Parcial'";
    if ($status === 'vencido') $where[] = "$pago IN ('Não', 'Parcial') AND t.vencimento < curDate()";

    $from = " FROM receber t
    LEFT JOIN romaneio_venda r ON t.id_romaneio = r.id
    LEFT JOIN planos_pgto pl ON r.plano_pgto = pl.id
    LEFT JOIN clientes c ON c.id = t.cliente
    LEFT JOIN categorias_receber cr ON cr.id = t.categoria_receber
    LEFT JOIN centros_custo cc ON cc.id = t.centro_custo
    WHERE " . implode(' AND ', $where);

    // Card clicado: vale só para a lista (os totais dos cards ignoram)
    $ordem = "ORDER BY CASE WHEN $pago IN ('Não','Parcial') AND t.vencimento < curDate() THEN 1
                        WHEN $pago IN ('Não','Parcial') THEN 2 ELSE 3 END, t.vencimento";
    $where_card = '';
    if ($card == 'Vencidas') $where_card = " AND t.vencimento < curDate() AND $pago IN ('Não','Parcial')";
    if ($card == 'Recebidas') { $where_card = " AND $pago = 'Sim'"; $ordem = "ORDER BY t.data_pgto DESC"; }
    if ($card == 'AVencer') $where_card = " AND t.vencimento >= curDate() AND $pago IN ('Não','Parcial')";

    return [
        'from' => $from,
        'params' => $p,
        'pago' => $pago,
        'where_card' => $where_card,
        'ordem' => $ordem,
        'dataInicial' => $dataInicial,
        'dataFinal' => $dataFinal,
        'tipo_data' => $tipo_data,
        'categoria' => $categoria,
        'status' => $status,
        'card' => $card,
    ];
}
