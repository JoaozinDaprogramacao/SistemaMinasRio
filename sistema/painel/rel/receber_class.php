<?php
// receber_class.php
@session_start();
require_once("../verificar.php");
require_once("../../conexao.php");
require_once(__DIR__ . "/../seguranca.php");
seguranca_exigir_login();

// Os filtros chegam pela URL (botão PDF de Contas a Receber) e são repassados
// iguais para rel/receber.php, que aplica as mesmas regras da tela.
$mostrar_registros = @$_SESSION['registros'];
$id_usuario = @$_SESSION['id'];
$r = function ($k) { return (string) ($_REQUEST[$k] ?? ''); };
$params = [
    'card' => $r('card'),
    'dataInicial' => $r('dataInicial'),
    'dataFinal' => $r('dataFinal'),
    'tipo_data' => $r('tipo_data'),
    'cliente' => $r('cliente'),
    'forma_pgto' => $r('forma_pgto'),
    'tipo_conta' => $r('tipo_conta'),
    'categoria' => $r('categoria'),
    'centro' => $r('centro'),
    'status' => $r('status'),
    'mostrar_registros' => $mostrar_registros,
    'id_usuario' => $id_usuario,
    'token' => seguranca_token_rel(),
];
$url_pdf = $url_sistema . "painel/rel/receber.php?" . http_build_query($params);

// Gera o PDF
$html = file_get_contents($url_pdf);

//CARREGAR DOMPDF
require_once '../dompdf/autoload.inc.php';
use Dompdf\Dompdf;
use Dompdf\Options;

header("Content-Transfer-Encoding: binary");
header("Content-Type: image/png");

//INICIALIZAR A CLASSE DO DOMPDF
$options = new Options();
$options->set('isRemoteEnabled', TRUE);
$pdf = new DOMPDF($options);

//Definir o tamanho do papel e orientação da página
$pdf->set_paper('A4', 'portrait');

//CARREGAR O CONTEÚDO HTML
$pdf->load_html($html);

//RENDERIZAR O PDF
$pdf->render();

//NOMEAR O PDF GERADO
$pdf->stream(
    'contas_receber.pdf',
    array("Attachment" => false)
);

?>