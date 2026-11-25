<?php

namespace App\Services;

use App\Models\Question;
use App\Models\QuestionBank;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use SimpleXMLElement;
use ZipArchive;

class QuestionImportService
{
    /**
     * Supported template columns in order:
     * type, difficulty, question_text, weight, option_a, option_b, option_c, option_d, option_e, correct_answer, rubric
     *
     * @return array{imported: int, errors: array<int, string>}
     */
    public function importFromFile(UploadedFile $file, QuestionBank $bank): array
    {
        $extension = strtolower($file->getClientOriginalExtension());

        $rows = match ($extension) {
            'csv', 'txt' => $this->parseCsv($file->getRealPath()),
            'xlsx' => $this->parseXlsx($file->getRealPath()),
            default => throw new RuntimeException('Format file tidak didukung. Gunakan file .csv atau .xlsx.'),
        };

        if (count($rows) <= 1) {
            throw new RuntimeException('File impor kosong atau hanya berisi baris header.');
        }

        // Remove header row
        array_shift($rows);

        $imported = 0;
        $errors = [];

        DB::transaction(function () use ($rows, $bank, &$imported, &$errors): void {
            foreach ($rows as $index => $row) {
                $rowNumber = $index + 2;
                $type = strtolower(trim((string) ($row[0] ?? '')));
                $difficulty = strtolower(trim((string) ($row[1] ?? 'medium')));
                $questionText = trim((string) ($row[2] ?? ''));
                $weight = max(1, (int) ($row[3] ?? 1));

                // Skip completely blank trailing rows
                if ($type === '' && $questionText === '') {
                    continue;
                }

                $type = $this->normalizeType($type);
                if ($type === null) {
                    $errors[] = "Baris {$rowNumber}: tipe soal '".trim((string) ($row[0] ?? ''))."' tidak valid (gunakan: pilihan_ganda, benar_salah, isian_singkat, atau esai).";

                    continue;
                }

                if ($questionText === '') {
                    $errors[] = "Baris {$rowNumber}: teks pertanyaan tidak boleh kosong.";

                    continue;
                }

                $difficulty = $this->normalizeDifficulty($difficulty);

                $optionA = trim((string) ($row[4] ?? ''));
                $optionB = trim((string) ($row[5] ?? ''));
                $optionC = trim((string) ($row[6] ?? ''));
                $optionD = trim((string) ($row[7] ?? ''));
                $optionE = trim((string) ($row[8] ?? ''));
                $correctAnswer = trim((string) ($row[9] ?? ''));
                $rubric = trim((string) ($row[10] ?? ''));

                if ($type === 'multiple_choice') {
                    $options = array_filter([
                        'A' => $optionA,
                        'B' => $optionB,
                        'C' => $optionC,
                        'D' => $optionD,
                        'E' => $optionE,
                    ], fn (string $val): bool => $val !== '');

                    if (count($options) < 2) {
                        $errors[] = "Baris {$rowNumber}: pilihan ganda minimal memiliki 2 opsi jawaban.";

                        continue;
                    }

                    $correctKey = strtoupper($correctAnswer);
                    if (! array_key_exists($correctKey, $options)) {
                        $errors[] = "Baris {$rowNumber}: kunci jawaban '{$correctAnswer}' tidak cocok dengan opsi yang tersedia.";

                        continue;
                    }

                    $question = Question::create([
                        'question_bank_id' => $bank->id,
                        'type' => 'multiple_choice',
                        'difficulty' => $difficulty,
                        'question_text' => $questionText,
                        'default_weight' => $weight,
                    ]);

                    $order = 1;
                    foreach ($options as $key => $text) {
                        $question->options()->create([
                            'option_text' => $text,
                            'is_correct' => $key === $correctKey,
                            'order' => $order++,
                        ]);
                    }

                    $imported++;
                } elseif ($type === 'true_false') {
                    $normalized = strtolower($correctAnswer);
                    if (! in_array($normalized, ['true', 'false', 'benar', 'salah', '1', '0', 'a', 'b'], true)) {
                        $errors[] = "Baris {$rowNumber}: kunci jawaban Benar/Salah harus diisi 'Benar' atau 'Salah'.";

                        continue;
                    }

                    $isTrueCorrect = in_array($normalized, ['true', 'benar', '1', 'a'], true);

                    $question = Question::create([
                        'question_bank_id' => $bank->id,
                        'type' => 'true_false',
                        'difficulty' => $difficulty,
                        'question_text' => $questionText,
                        'default_weight' => $weight,
                    ]);

                    $question->options()->createMany([
                        ['option_text' => 'Benar', 'is_correct' => $isTrueCorrect, 'order' => 1],
                        ['option_text' => 'Salah', 'is_correct' => ! $isTrueCorrect, 'order' => 2],
                    ]);

                    $imported++;
                } elseif ($type === 'short_answer') {
                    $accepted = array_values(array_filter(
                        array_map('trim', explode('|', $correctAnswer)),
                        fn (string $v): bool => $v !== ''
                    ));

                    if ($accepted === []) {
                        $errors[] = "Baris {$rowNumber}: isian singkat wajib memiliki minimal 1 kunci jawaban.";

                        continue;
                    }

                    Question::create([
                        'question_bank_id' => $bank->id,
                        'type' => 'short_answer',
                        'difficulty' => $difficulty,
                        'question_text' => $questionText,
                        'default_weight' => $weight,
                        'accepted_answers' => $accepted,
                        'case_sensitive' => false,
                    ]);

                    $imported++;
                } else {
                    Question::create([
                        'question_bank_id' => $bank->id,
                        'type' => 'essay',
                        'difficulty' => $difficulty,
                        'question_text' => $questionText,
                        'default_weight' => $weight,
                        'rubric' => $rubric !== '' ? $rubric : null,
                    ]);

                    $imported++;
                }
            }
        });

        return [
            'imported' => $imported,
            'errors' => $errors,
        ];
    }

    /**
     * Parse CSV with automatic delimiter detection (comma or semicolon).
     *
     * @return array<int, array<int, string>>
     */
    protected function parseCsv(string $path): array
    {
        $handle = fopen($path, 'rb');
        if (! $handle) {
            throw new RuntimeException('Gagal membaca file CSV.');
        }

        $firstLine = fgets($handle);
        if ($firstLine === false) {
            fclose($handle);

            return [];
        }

        // Strip UTF-8 BOM if present
        $firstLine = preg_replace('/^\xEF\xBB\xBF/', '', $firstLine) ?? $firstLine;
        $delimiter = substr_count($firstLine, ';') > substr_count($firstLine, ',') ? ';' : ',';

        rewind($handle);
        $rows = [];
        while (($data = fgetcsv($handle, 0, $delimiter)) !== false) {
            if (isset($data[0])) {
                $data[0] = preg_replace('/^\xEF\xBB\xBF/', '', (string) $data[0]) ?? $data[0];
            }
            $rows[] = $data;
        }

        fclose($handle);

        return $rows;
    }

    /**
     * Parse basic XLSX worksheet (sheet1) natively using ZipArchive + SimpleXML.
     *
     * @return array<int, array<int, string>>
     */
    protected function parseXlsx(string $path): array
    {
        if (! class_exists(ZipArchive::class)) {
            throw new RuntimeException('Ekstensi PHP ZipArchive tidak tersedia untuk membaca file .xlsx. Silakan gunakan format .csv.');
        }

        $zip = new ZipArchive;
        if ($zip->open($path) !== true) {
            throw new RuntimeException('File .xlsx tidak valid atau rusak.');
        }

        $sharedStrings = [];
        $sharedXml = $zip->getFromName('xl/sharedStrings.xml');
        if ($sharedXml !== false) {
            $xml = new SimpleXMLElement($sharedXml);
            foreach ($xml->si as $si) {
                if (isset($si->t)) {
                    $sharedStrings[] = (string) $si->t;
                } else {
                    $text = '';
                    foreach ($si->r as $run) {
                        $text .= (string) $run->t;
                    }
                    $sharedStrings[] = $text;
                }
            }
        }

        $sheetXml = $zip->getFromName('xl/worksheets/sheet1.xml');
        $zip->close();

        if ($sheetXml === false) {
            throw new RuntimeException('Worksheet utama tidak ditemukan di dalam file .xlsx.');
        }

        $sheet = new SimpleXMLElement($sheetXml);
        $rows = [];

        foreach ($sheet->sheetData->row as $row) {
            $currentRow = array_fill(0, 11, '');
            foreach ($row->c as $cell) {
                $ref = (string) $cell['r'];
                $colLetters = preg_replace('/\d+/', '', $ref) ?? 'A';
                $colIndex = $this->columnLettersToIndex($colLetters);
                if ($colIndex > 10) {
                    continue;
                }

                $type = (string) $cell['t'];
                if ($type === 's') {
                    $idx = (int) $cell->v;
                    $currentRow[$colIndex] = $sharedStrings[$idx] ?? '';
                } elseif ($type === 'inlineStr') {
                    $currentRow[$colIndex] = (string) ($cell->is->t ?? '');
                } else {
                    $currentRow[$colIndex] = (string) ($cell->v ?? '');
                }
            }
            $rows[] = $currentRow;
        }

        return $rows;
    }

    protected function columnLettersToIndex(string $letters): int
    {
        $letters = strtoupper($letters);
        $index = 0;
        $length = strlen($letters);
        for ($i = 0; $i < $length; $i++) {
            $index = $index * 26 + (ord($letters[$i]) - ord('A') + 1);
        }

        return $index - 1;
    }

    protected function normalizeType(string $raw): ?string
    {
        return match ($raw) {
            'multiple_choice', 'pilihan_ganda', 'pilihan ganda', 'pg' => 'multiple_choice',
            'true_false', 'benar_salah', 'benar/salah', 'benar salah', 'bs' => 'true_false',
            'short_answer', 'isian_singkat', 'isian singkat', 'isian' => 'short_answer',
            'essay', 'esai', 'uraian' => 'essay',
            default => null,
        };
    }

    protected function normalizeDifficulty(string $raw): string
    {
        return match ($raw) {
            'easy', 'mudah' => 'easy',
            'hard', 'sulit', 'sukar' => 'hard',
            default => 'medium',
        };
    }

    /**
     * Generate a native .xlsx Excel template file with Indonesian column names and example rows.
     */
    public function generateXlsxTemplate(): string
    {
        $tmpFile = tempnam(sys_get_temp_dir(), 'tpl_soal_');
        if ($tmpFile === false) {
            throw new RuntimeException('Gagal membuat file template sementara.');
        }

        $zip = new ZipArchive;
        if ($zip->open($tmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Gagal mengemas file template Excel (.xlsx).');
        }

        $rows = [
            [
                'Tipe Soal',
                'Tingkat Kesulitan',
                'Pertanyaan',
                'Bobot Nilai',
                'Opsi A',
                'Opsi B',
                'Opsi C',
                'Opsi D',
                'Opsi E',
                'Kunci Jawaban',
                'Pedoman Penskoran / Rubrik',
            ],
            [
                'pilihan_ganda',
                'mudah',
                'Hasil dari 12 + (-5) adalah...',
                1,
                '7',
                '-7',
                '17',
                '-17',
                '',
                'A',
                '',
            ],
            [
                'benar_salah',
                'mudah',
                'Bilangan prima terkecil adalah 2.',
                1,
                'Benar',
                'Salah',
                '',
                '',
                '',
                'Benar',
                '',
            ],
            [
                'isian_singkat',
                'sedang',
                'Siapakah proklamator kemerdekaan Indonesia sekaligus presiden pertama RI?',
                2,
                '',
                '',
                '',
                '',
                '',
                'Ir. Soekarno|Soekarno|Bung Karno',
                '',
            ],
            [
                'esai',
                'sulit',
                'Jelaskan perbedaan perubahan fisika dan perubahan kimia beserta masing-masing 2 contohnya!',
                5,
                '',
                '',
                '',
                '',
                '',
                '',
                'Skor 5: Menyebutkan perbedaan tepat + 2 contoh fisika + 2 contoh kimia.',
            ],
        ];

        $sheetRowsXml = '';
        foreach ($rows as $rIdx => $row) {
            $rowNum = $rIdx + 1;
            $sheetRowsXml .= "<row r=\"{$rowNum}\">";
            foreach ($row as $cIdx => $val) {
                $colLetter = chr(ord('A') + $cIdx);
                $cellRef = "{$colLetter}{$rowNum}";
                $styleAttr = $rowNum === 1 ? ' s="1"' : '';
                if (is_int($val) || is_float($val)) {
                    $sheetRowsXml .= "<c r=\"{$cellRef}\"{$styleAttr}><v>{$val}</v></c>";
                } else {
                    $escaped = htmlspecialchars((string) $val, ENT_XML1 | ENT_QUOTES, 'UTF-8');
                    $sheetRowsXml .= "<c r=\"{$cellRef}\"{$styleAttr} t=\"inlineStr\"><is><t>{$escaped}</t></is></c>";
                }
            }
            $sheetRowsXml .= '</row>';
        }

        $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>');

        $zip->addFromString('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>');

        $zip->addFromString('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Template Bank Soal" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>');

        $zip->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>');

        $zip->addFromString('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E293B"/></patternFill></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>');

        $zip->addFromString('xl/worksheets/sheet1.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="2" width="18" customWidth="1"/>
    <col min="3" max="3" width="48" customWidth="1"/>
    <col min="4" max="4" width="13" customWidth="1"/>
    <col min="5" max="9" width="20" customWidth="1"/>
    <col min="10" max="10" width="28" customWidth="1"/>
    <col min="11" max="11" width="38" customWidth="1"/>
  </cols>
  <sheetData>'.$sheetRowsXml.'</sheetData>
</worksheet>');

        $zip->close();

        return $tmpFile;
    }
}
