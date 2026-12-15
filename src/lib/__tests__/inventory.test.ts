import { describe, expect, it } from 'vitest'
import { lotsStatus, parseCsv, parseInventory, parsePrice, parseStatus } from '../inventory'

describe('CSV', () => {
  it('detecta vírgula (Google Sheets) e ponto e vírgula (Excel pt-BR)', () => {
    expect(parseCsv('a,b\n1,2')).toEqual([['a', 'b'], ['1', '2']])
    expect(parseCsv('a;b\r\n1;2\r\n')).toEqual([['a', 'b'], ['1', '2']])
  })
  it('respeita aspas, vírgulas e aspas escapadas dentro do campo', () => {
    expect(parseCsv('obs,lote\n"esquina, frente ""norte""",3')).toEqual([['obs', 'lote'], ['esquina, frente "norte"', '3']])
  })
  it('ignora BOM e linhas vazias', () => {
    expect(parseCsv('﻿a,b\n\n1,2\n')).toEqual([['a', 'b'], ['1', '2']])
  })
})

describe('vocabulário do comercial', () => {
  it('normaliza status escritos por corretores', () => {
    expect(parseStatus('Disponível')).toBe('disponivel')
    expect(parseStatus('À venda')).toBe('disponivel')
    expect(parseStatus('Em negociação')).toBe('reservado')
    expect(parseStatus('VENDIDO')).toBe('vendido')
    expect(parseStatus('permuta')).toBe('bloqueado')
    expect(parseStatus('talvez')).toBeNull()
  })
  it('lê preços no padrão brasileiro', () => {
    expect(parsePrice('R$ 180.000,00')).toBe(180000)
    expect(parsePrice('180000')).toBe(180000)
    expect(parsePrice('180.000')).toBe(180000)
    expect(parsePrice('185,5 mil')).toBe(185500)
    expect(parsePrice('')).toBeNull()
    expect(parsePrice('consultar')).toBeNull()
  })
})

describe('quadras por letra (condomínios)', () => {
  it('lê "Quadra A", "B" e "qd. c" como quadras textuais', () => {
    const inv = parseInventory(['Quadra,Lote,Status', 'Quadra A,3,Vendido', 'B,12,Disponível', 'qd. c,1,Reservado'].join('\n'))
    expect(inv.issues).toEqual([])
    expect(inv.entries.get('A-03')?.status).toBe('vendido')
    expect(inv.entries.get('B-12')?.status).toBe('disponivel')
    expect(inv.entries.get('C-01')?.status).toBe('reservado')
    expect(lotsStatus(inv, 'A', [3])?.status).toBe('vendido')
  })
})

describe('planilha de disponibilidade', () => {
  const csv = [
    'QD;LT;Situação;Valor (R$);Obs;Atualizado em',
    'Q27;05;Vendido;;;10/12/2026',
    '27;4;Disponível;R$ 190.000,00;esquina;14/12/2026',
    '27;3;Reservado;R$ 180.000,00;;02/12/2026',
    '27;9;???;;;',
    ';8;Disponível;;;',
    '27;4;Disponível;R$ 195.000,00;;',
  ].join('\n')
  const inv = parseInventory(csv)

  it('aceita sinônimos de cabeçalho e extrai quadra/lote de texto', () => {
    expect(inv.entries.get('27-05')?.status).toBe('vendido')
    expect(inv.entries.get('27-04')).toEqual({ status: 'disponivel', price: 195000 })
  })
  it('conta por status sem duplicar lotes repetidos', () => {
    expect(inv.counts).toEqual({ disponivel: 1, reservado: 1, vendido: 1, bloqueado: 0 })
  })
  it('relata linhas ignoradas para o comercial corrigir', () => {
    expect(inv.issues).toHaveLength(3)
    expect(inv.issues.join(' ')).toMatch(/Linha 5: status "\?\?\?"/)
    expect(inv.issues.join(' ')).toMatch(/repetido/)
  })
  it('usa a data de atualização mais recente', () => {
    expect(inv.updatedAt).toBe('14/12/2026')
  })
  it('exige as colunas essenciais', () => {
    expect(parseInventory('lote,preco\n1,2').issues[0]).toMatch(/Quadra, Lote e Status/)
  })
  it('lotes somados: vale o status mais restritivo e os preços somam', () => {
    expect(lotsStatus(inv, 27, [4])).toEqual({ status: 'disponivel', price: 195000, missing: false })
    expect(lotsStatus(inv, 27, [3, 4])?.status).toBe('reservado')
    expect(lotsStatus(inv, 27, [3, 4])?.price).toBe(375000)
    expect(lotsStatus(inv, 27, [4, 5])?.status).toBe('vendido')
    expect(lotsStatus(inv, 27, [4, 99])?.missing).toBe(true)
    expect(lotsStatus(null, 27, [4])).toBeNull()
  })
})
