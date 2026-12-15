# Reads lines from a JSON file ["...", ...] and writes 0.wav, 1.wav ... with the Windows Indian English voice.
param($json, $out)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
$s = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$v = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | ? { $_.Language -eq 'en-IN' } | Select-Object -First 1
if ($v) { $s.Voice = $v }
$s.Options.SpeakingRate = 0.95
$as = [System.WindowsRuntimeSystemExtensions].GetMethods() | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
$lines = [IO.File]::ReadAllText($json, [Text.Encoding]::UTF8) | ConvertFrom-Json
for ($i = 0; $i -lt $lines.Count; $i++) {
  $t = $as.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null, @($s.SynthesizeTextToStreamAsync($lines[$i])))
  $t.Wait()
  $n = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($t.Result)
  $f = [IO.File]::Create((Join-Path $out "$i.wav")); $n.CopyTo($f); $f.Close()
}
Write-Output $s.Voice.DisplayName
