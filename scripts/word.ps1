param([Parameter(Mandatory=$true)][string]$InputFile,[Parameter(Mandatory=$true)][string]$OutputFile,[string]$TestDoc)
$ErrorActionPreference = 'Stop'
$word = $null
$doc = $null
try {
    $word = New-Object -ComObject Word.Application
    $word.Visible = $false
    $word.DisplayAlerts = 0
    $word.AutomationSecurity = 3
    $priorUpdate = $word.Options.UpdateLinksAtOpen
    $word.Options.UpdateLinksAtOpen = $false
    $doc = $word.Documents.Open($InputFile,$false,$true,$false)
    $doc.ExportAsFixedFormat($OutputFile,17)
    if ($TestDoc) { $doc.SaveAs2($TestDoc,0) }
} finally {
    try {
        if ($doc) { $doc.Close([ref]0) }
    } finally {
        if ($word) {
            try { if ($null -ne $priorUpdate) { $word.Options.UpdateLinksAtOpen = $priorUpdate } }
            finally { $word.Quit([ref]0) }
        }
    }
}
