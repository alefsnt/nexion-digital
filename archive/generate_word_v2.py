import os
import docx
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH

def create_doc():
    doc = docx.Document()
    
    # Title
    title = doc.add_heading('NEXION - Atualização de Regras, Balanceamento e Personagens (Patch 2026)', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_paragraph('Este documento consolida as diferenças entre o Manual Oficial do board game físico e o código atual do jogo digital, refletindo as melhorias de qualidade de vida (QoL), adaptações de UI/UX, ajustes de balanceamento dinâmico e proteção mecânica inseridos durante os playtests de programação.')
    
    # Section 1
    doc.add_heading('1. Mecânicas Base Alteradas e Ajustadas', level=1)
    
    table1 = doc.add_table(rows=1, cols=3)
    table1.style = 'Table Grid'
    hdr1 = table1.rows[0].cells
    hdr1[0].text = 'Mecânica'
    hdr1[1].text = 'Regra do Manual'
    hdr1[2].text = 'Nova Regra Implementada (Jogo Digital)'
    
    data1 = [
        ('Penalidade de Exaustão (Inventário)', 'O limite de inventário do jogador é reduzido para 2 no momento que fica exausto.', 'Regra dos 4 Recursos e Trava Anti-Loop: A penalidade força descarte da metade dos itens, mas apenas se o jogador possuir mais de 4 itens. Se tiver 4 ou menos, fica isento. A punição também não engatilha múltiplas vezes seguidas.'),
        ('Resolução de Ameaças', 'Não especificado (geralmente resolvida no fim do turno físico).', 'Resposta Imediata: As punições de Dissonância e Interferência afetam os jogadores no exato momento em que a janela da ameaça é fechada.'),
        ('Seleção na Sobrecarga Anímica', 'O grupo escolhe qualquer personagem para ficar Exausto.', 'Assistência de HUD: Os botões exibem o total de recursos exato de cada jogador entre parênteses, para o grupo sacrificar quem tem 4 itens ou menos (protegidos).'),
        ('Abrir Fenda (Viagem Interdimensional)', 'Apenas possível de um bloco de Trilha para outro gastando 1 Chave.', 'Expansão de Fenda: Possível abrir fendas da Encruzilhada, e Trilhas de mundos "Selados" facilitam as viagens funcionando como âncoras válidas.'),
        ('Escambo (Trocar)', 'Troca mútua de recursos com quem estiver no mesmo bloco.', 'Doação Livre: O menu de Escambo aceita doações unilaterais, onde um jogador pode transferir recursos vitais sem exigir nada em troca.')
    ]
    for row_data in data1:
        row = table1.add_row().cells
        row[0].text = row_data[0]
        row[1].text = row_data[1]
        row[2].text = row_data[2]
        
    doc.add_page_break()
    
    # Section 2
    doc.add_heading('2. Quadro Comparativo de Habilidades dos Personagens', level=1)
    doc.add_paragraph('As habilidades dos Ressonadores precisaram ser traduzidas da manipulação de peças de papel/token para um motor de código em JavaScript. Muitas ganharam QoL (Quality of Life) para diminuir o microgerenciamento ou foram convertidas de mecânicas reativas para mecânicas preditivas/automáticas.')
    
    table2 = doc.add_table(rows=1, cols=3)
    table2.style = 'Table Grid'
    hdr2 = table2.rows[0].cells
    hdr2[0].text = 'Personagem / Habilidade'
    hdr2[1].text = 'Manual Físico'
    hdr2[2].text = 'Motor Digital (script.js)'
    
    data2 = [
        ('TESSARA\n(Mãos Habilidosas / Troca)', 'Pode trocar 1 recurso do inventário com o suprimento por Semente/Fruto (Ação de Trocar).', 'Transmutação Instantânea: Ganhou UI dedicada que não gasta ação do turno. Além disso, ela tem a flag de ignorar restrições geográficas (distância) em certas trocas com aliados.'),
        ('TORVEN\n(Vigilância Constante)', 'Pode sofrer a penalidade de um aliado no lugar dele.', 'Sistema de Absorção Interativo: Permite absorver Ferido/Exausto via UI, puxando penalidades de aliados no mesmo mundo com apenas 1 clique no HUD, além de intercepts passivos.'),
        ('ELION\n(Hino da Purificação)', 'Jogue para cancelar os efeitos de uma carta de Interferência recém-revelada (Reativo).', 'Escudo Preditivo Automático: Devido às limitações de interromper pop-ups no código, a carta ativa a flag "interferenciaProtegida" que automaticamente cessa a PRÓXIMA ameaça que for comprada.'),
        ('AURENYA\n(Jardim Suspenso)', 'Guarda recursos "fisicamente" sobre a carta para qualquer aliado usar.', 'Injeção Direta: A ausência de "tokens físicos na carta" converteu a habilidade para gerar os frutos/sementes e distribuí-los imediatamente para inventários ou tabuleiro.'),
        ('NERION\n(Visão Clara)', 'Pode olhar o topo do deck de Interferência para manter ou colocar no fundo.', 'Vidente de Interferência: Possui um modal preditivo automático (Pop-up de Nerion) para inspecionar a Ameaça global antes que o ciclo estoure, facilitando o planejamento tático do esquadrão.'),
        ('ORIEN\n(Bússola Interna)', 'Não gasta Chave para transitar de mundo a partir de uma Trilha.', 'Isenção Parametrizada: A lógica de Abertura de Fenda possui uma condicional rígida que checa o ID de Orien e zera os custos exigidos de Chave na interface gráfica.')
    ]
    for row_data in data2:
        row = table2.add_row().cells
        row[0].text = row_data[0]
        row[1].text = row_data[1]
        row[2].text = row_data[2]
        
    doc.add_page_break()
    
    # Section 3 (Anexo)
    doc.add_heading('ANEXO: Escalabilidade e Modos de Jogo (1 a 5+ Jogadores)', level=1)
    doc.add_paragraph('No manual base, a Derrota era fixa em 10 espaços de Esquecimento e a Vitória em 4 Nexos. O jogo digital assume balanço matemático de acordo com o tamanho da equipe:')
    
    table3 = doc.add_table(rows=1, cols=4)
    table3.style = 'Table Grid'
    hdr3 = table3.rows[0].cells
    hdr3[0].text = 'Nº de Jogadores'
    hdr3[1].text = 'Modo / Dinâmica'
    hdr3[2].text = 'Trilha Máxima (Game Over)'
    hdr3[3].text = 'Nexos (Vitória)'
    
    modes = [
        ('1 Jogador', 'Solo Balanceado', '14 espaços', '3 Nexos'),
        ('1 a 2 Jogadores', 'Padrão / Dupla', '15 espaços', '3 Nexos'),
        ('3 Jogadores', 'Grupo Médio', '12 espaços', '4 Nexos'),
        ('4 Jogadores', 'Grupo Cheio', '12 espaços', '4 Nexos'),
        ('5+ Jogadores', 'Sobrevivência Coletiva', '12 espaços', '4 Nexos')
    ]
    
    for row_data in modes:
        row = table3.add_row().cells
        row[0].text = row_data[0]
        row[1].text = row_data[1]
        row[2].text = row_data[2]
        row[3].text = row_data[3]
        
    output_path = r'C:\Users\alefp\Documents\antigravity\elegant-bardeen\docs\Alteracoes_Regras_e_Modos_v2.docx'
    doc.save(output_path)
    print("Document generated successfully!")

if __name__ == '__main__':
    create_doc()
