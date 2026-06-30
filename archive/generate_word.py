import os
import docx
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH

def create_doc():
    doc = docx.Document()
    
    # Title
    title = doc.add_heading('NEXION - Atualização de Regras e Balanceamento (Patch 2026)', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_paragraph('Este documento consolida as diferenças entre o Manual Oficial e o código atual do jogo, refletindo as melhorias de qualidade de vida (QoL), ajustes de balanceamento dinâmico e proteção mecânica inseridos durante os playtests.')
    
    # Section 1
    doc.add_heading('1. Mecânicas Alteradas e Ajustadas', level=1)
    
    table = doc.add_table(rows=1, cols=3)
    table.style = 'Table Grid'
    hdr_cells = table.rows[0].cells
    hdr_cells[0].text = 'Mecânica'
    hdr_cells[1].text = 'Regra do Manual'
    hdr_cells[2].text = 'Nova Regra Implementada (Jogo Atual)'
    
    # Row 1
    row_cells = table.add_row().cells
    row_cells[0].text = 'Penalidade de Exaustão (Inventário)'
    row_cells[1].text = 'O limite de inventário do jogador é reduzido para 2 no momento que fica exausto.'
    row_cells[2].text = 'Regra dos 4 Recursos e Trava Anti-Loop: A penalidade força descarte da metade dos itens, mas apenas se o jogador possuir mais de 4 itens (margem de segurança). Se tiver 4 ou menos, fica isento. Além disso, a punição só ocorre uma vez por rodada de exaustão.'
    
    # Row 2
    row_cells = table.add_row().cells
    row_cells[0].text = 'Resolução de Ameaças / Tempo de Punição'
    row_cells[1].text = 'Não especificado (geralmente aplicada ao fim do turno via cronômetro natural).'
    row_cells[2].text = 'Resposta Imediata: As punições de Dissonância e Interferência (como descarte por Sobrecarga de Inventário) surgem e afetam os jogadores no momento exato em que a janela da ameaça é fechada, evitando atrasos e dessincronização.'
    
    # Row 3
    row_cells = table.add_row().cells
    row_cells[0].text = 'Seleção de Alvos na Sobrecarga Anímica'
    row_cells[1].text = 'O grupo escolhe qualquer personagem para ficar Exausto.'
    row_cells[2].text = 'Assistência de HUD Estratégico: Ao selecionar o alvo, os botões agora exibem exatamente o total de recursos de cada jogador entre parênteses, permitindo que a equipe escolha sacrificar estrategicamente quem tem 4 itens ou menos.'
    
    # Row 4
    row_cells = table.add_row().cells
    row_cells[0].text = 'Ação de Abrir Fenda (Viagem Interdimensional)'
    row_cells[1].text = 'Apenas possível de um bloco de Trilha para outro gastando 1 Chave.'
    row_cells[2].text = 'Expansão de Fenda: Jogadores também podem abrir fendas partindo da Encruzilhada, e as Trilhas de mundos que já foram "Selados" facilitam as viagens e são consideradas âncoras válidas.'
    
    # Row 5
    row_cells = table.add_row().cells
    row_cells[0].text = 'Ação de Trocar (Escambo)'
    row_cells[1].text = 'Troca mútua de recursos com quem estiver no mesmo bloco. Troca com o repositório custa 2 para 1.'
    row_cells[2].text = 'Doação Livre: O menu de Escambo foi flexibilizado para aceitar doações unilaterais, onde um jogador pode transferir recursos vitais sem exigir nada em troca de seus aliados no mesmo local.'
    
    doc.add_page_break()
    
    # Section 2 (Anexo)
    doc.add_heading('ANEXO: Escalabilidade e Modos de Jogo (1 a 5+ Jogadores)', level=1)
    doc.add_paragraph('Para manter a tensão da Trilha do Esquecimento (Derrota) e o esforço cooperativo (Vitória) equivalentes independentemente do tamanho do grupo, o jogo digital assumiu uma tabela de balanceamento automático das condições de vitória/derrota. No manual base, a Derrota era fixa em 10 espaços e a Vitória em 4 Nexos.')
    
    table2 = doc.add_table(rows=1, cols=4)
    table2.style = 'Table Grid'
    hdr2 = table2.rows[0].cells
    hdr2[0].text = 'Nº de Jogadores'
    hdr2[1].text = 'Modo / Dinâmica'
    hdr2[2].text = 'Máximo de Esquecimento (Game Over)'
    hdr2[3].text = 'Nexos Necessários (Vitória)'
    
    modes = [
        ('1 Jogador', 'Solo Balanceado', '14 espaços', '3 Nexos'),
        ('1 a 2 Jogadores', 'Padrão / Dupla', '15 espaços', '3 Nexos'),
        ('3 Jogadores', 'Grupo Médio', '12 espaços', '4 Nexos'),
        ('4 Jogadores', 'Grupo Cheio', '12 espaços', '4 Nexos'),
        ('5+ Jogadores', 'Sobrevivência Coletiva', '12 espaços', '4 Nexos')
    ]
    
    for row_data in modes:
        row_cells = table2.add_row().cells
        row_cells[0].text = row_data[0]
        row_cells[1].text = row_data[1]
        row_cells[2].text = row_data[2]
        row_cells[3].text = row_data[3]
        
    doc.add_paragraph('\nObservação: No Modo "Solo Balanceado" o desafio é ligeiramente intensificado na trilha da Ameaça em relação a uma dupla convencional, forçando o jogador a um ritmo de exploração e sacrifício mais apertado.')
    
    output_path = r'C:\Users\alefp\Documents\antigravity\elegant-bardeen\docs\Alteracoes_Regras_e_Modos.docx'
    doc.save(output_path)
    print("Document created successfully at:", output_path)

if __name__ == '__main__':
    create_doc()
