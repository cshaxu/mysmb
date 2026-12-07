#include "ppu/frame_cache.h"
#include <string.h>

void mysmb_ppu_frame_workspace_bind(struct mysmb_ppu_frame_workspace *workspace,
    mygames_kvm_u8 MYSMB_PPU_FRAME_FAR *decoded)
{
    workspace->decoded=decoded;workspace->chr=0;
    workspace->chr_size=0U;workspace->valid=0U;workspace->bg=0;workspace->bg_second=0;workspace->bg_valid=0U;workspace->bg_damage.full=0U;workspace->bg_damage.count=0U;memset(workspace->bg_damage.tiles,0,MYSMB_PPU_BACKGROUND_DAMAGE_BYTES);workspace->expand=mysmb_io_palette_expand_portable;workspace->expand_context=0;workspace->nibble_expand=mysmb_io_nibble_expand;workspace->slot_rows_copy=0;
}
void mysmb_ppu_frame_expansion_bind(struct mysmb_ppu_frame_workspace *w,
    mysmb_io_palette_expand expand,void *context)
{
    if(w){w->expand=expand?expand:mysmb_io_palette_expand_portable;w->expand_context=context;}
}
void mysmb_ppu_frame_nibble_bind(struct mysmb_ppu_frame_workspace *w,
    mysmb_io_nibble_expander expand)
{if(w)w->nibble_expand=expand?expand:mysmb_io_nibble_expand;}
void mysmb_ppu_frame_slot_rows_bind(struct mysmb_ppu_frame_workspace *w,
    mysmb_ppu_slot_rows_copier copy)
{if(w)w->slot_rows_copy=copy;}

static void mysmb_ppu_prepare_chr(const struct mysmb_ppu_state *state,
    struct mysmb_ppu_frame_workspace *workspace)
{
    mygames_kvm_u16 row,p;
    /* Spread a reversed nibble into four two-bit pixel lanes. */
    static const mygames_kvm_u8 spread[16]={0U,64U,16U,80U,4U,68U,20U,84U,
        1U,65U,17U,81U,5U,69U,21U,85U};
    mygames_kvm_u8 low,high;
    if(workspace==0 || workspace->decoded==0)return;
    if(workspace->valid && workspace->chr==state->chr_data &&
        workspace->chr_size==state->chr_data_size)return;
    for(row=0U;row<4096U;++row) {
        p=(mygames_kvm_u16)((row/8U)*16U+(row&7U));
        low=(state->chr_data && p<state->chr_data_size)?state->chr_data[p]:0U;
        high=(state->chr_data && p+8U<state->chr_data_size)?state->chr_data[p+8U]:0U;
        workspace->decoded[row*2U]=(mygames_kvm_u8)(spread[low>>4U]|(spread[high>>4U]<<1U));
        workspace->decoded[row*2U+1U]=(mygames_kvm_u8)(spread[low&15U]|(spread[high&15U]<<1U));
    }
    workspace->chr=state->chr_data;workspace->chr_size=state->chr_data_size;
    workspace->valid=1U;
}

/* Persistent palette slots retain raw opacity independently of display color.
 * Snapshot all attribute bytes only after their dependent tiles are updated. */
void mysmb_ppu_frame_background_bind(struct mysmb_ppu_frame_workspace *w,
    mygames_kvm_u8 MYSMB_PPU_FRAME_FAR *storage,mygames_kvm_u16 capacity)
{
    if(!w)return;
    w->bg=capacity>=MYSMB_PPU_BACKGROUND_BYTES?storage:0;w->bg_second=0;w->bg_valid=0U;
    w->bg_chr=0;w->bg_size=0U;w->bg_pattern=0U;w->bg_visible=0U;w->bg_tiles=0UL;
    w->bg_damage.full=0U;w->bg_damage.count=0U;memset(w->bg_damage.tiles,0,MYSMB_PPU_BACKGROUND_DAMAGE_BYTES);
}
void mysmb_ppu_frame_background_byte_bind(struct mysmb_ppu_frame_workspace *w,
    mygames_kvm_u8 MYSMB_PPU_FRAME_FAR *first,mygames_kvm_u16 first_capacity,
    mygames_kvm_u8 MYSMB_PPU_FRAME_FAR *second,mygames_kvm_u16 second_capacity)
{
    mysmb_ppu_frame_background_bind(w,first,first_capacity);
    if(w && w->bg && second && second_capacity>=MYSMB_PPU_BACKGROUND_SECOND_BYTES)
        w->bg_second=second;
}
static void mysmb_ppu_slot_prepare(const struct mysmb_ppu_state *s,
    struct mysmb_ppu_frame_workspace *w)
{
    mygames_kvm_u16 t,ty,tx,a,ai,base,fy,p,dest,i,decoded_offset;
    mygames_kvm_u8 tile,attr,pal,lo,hi,c0,c1;
    mygames_kvm_u8 MYSMB_PPU_FRAME_FAR *old,*image;
    int all;
    if(!w || !w->bg)return;
    w->bg_damage.full=0U;w->bg_damage.count=0U;memset(w->bg_damage.tiles,0,MYSMB_PPU_BACKGROUND_DAMAGE_BYTES);
    all=!w->bg_valid || w->bg_chr!=s->chr_data || w->bg_size!=s->chr_data_size ||
        w->bg_pattern!=(s->visible_ppu_control_0&16U) ||
        w->bg_visible!=(mygames_kvm_u8)(s->visible_ppu_mask&8U);
    if(!all && memcmp(w->bg,s->name_table,2048U)==0)return;
    if(all) {
        w->bg_damage.full=1U;
        w->bg_damage.count=1920U;
        memset(w->bg_damage.tiles,255,MYSMB_PPU_BACKGROUND_DAMAGE_BYTES);
    }
    base=(s->visible_ppu_control_0&16U)?4096U:0U;
    old=w->bg;image=w->bg+2048U;
    for(t=0U;t<2U;++t)for(ty=0U;ty<30U;++ty) {
        /* Reject an unchanged tile row and its shared attribute row in bulk.
         * Snapshot remains old until all dependent tiles have been refreshed. */
        if(!all && memcmp(old+t*1024U+ty*32U,
            s->name_table[t]+ty*32U,32U)==0 &&
            memcmp(old+t*1024U+960U+(ty>>2U)*8U,
                s->name_table[t]+960U+(ty>>2U)*8U,8U)==0)continue;
        for(tx=0U;tx<32U;++tx) {
        a=(mygames_kvm_u16)(ty*32U+tx);
        ai=(mygames_kvm_u16)(960U+(ty>>2U)*8U+(tx>>2U));
        tile=s->name_table[t][a];attr=s->name_table[t][ai];
        if(!all && old[t*1024U+a]==tile && old[t*1024U+ai]==attr)continue;
        ++w->bg_tiles;
        if(!all)++w->bg_damage.count;
        w->bg_damage.tiles[(t*960U+ty*32U+tx)>>3U]|=
            (mygames_kvm_u8)(1U<<((t*960U+ty*32U+tx)&7U));
        pal=(mygames_kvm_u8)(((attr>>(((ty&2U)<<1U)+(tx&2U)))&3U)*4U);
        for(fy=0U;fy<8U;++fy) {
            p=(mygames_kvm_u16)(base+tile*16U+fy);
            if(w->bg_second) {
                image=t?w->bg_second:w->bg+2048U;
                dest=(mygames_kvm_u16)((ty*8U+fy)*256U+tx*8U);
            }else dest=(mygames_kvm_u16)(t*30720U+(ty*8U+fy)*128U+tx*4U);
            if(w->decoded) {
                decoded_offset=(mygames_kvm_u16)(base+tile*16U+fy*2U);
                lo=w->decoded[decoded_offset];hi=w->decoded[decoded_offset+1U];
            } else {
                lo=mysmb_ppu_pattern(s,p);hi=mysmb_ppu_pattern(s,(mygames_kvm_u16)(p+8U));
            }
            for(i=0U;i<4U;++i) {
                if(w->decoded) {
                    c0=(mygames_kvm_u8)(((i<2U?lo:hi)>>((i&1U)*4U))&3U);
                    c1=(mygames_kvm_u8)(((i<2U?lo:hi)>>((i&1U)*4U+2U))&3U);
                } else {
                    c0=(mygames_kvm_u8)(((lo>>(7U-i*2U))&1U)|(((hi>>(7U-i*2U))&1U)<<1U));
                    c1=(mygames_kvm_u8)(((lo>>(6U-i*2U))&1U)|(((hi>>(6U-i*2U))&1U)<<1U));
                }
                if(c0)c0=(mygames_kvm_u8)(c0+pal);
                if(c1)c1=(mygames_kvm_u8)(c1+pal);
                if(w->bg_second) {
                    image[dest+i*2U]=c0;image[dest+i*2U+1U]=c1;
                }else image[dest+i]=(mygames_kvm_u8)(c0|(c1<<4U));
            }
        }
        }
    }
    memcpy(old,s->name_table,2048U);
    w->bg_valid=1U;w->bg_chr=s->chr_data;w->bg_size=s->chr_data_size;
    w->bg_pattern=(mygames_kvm_u8)(s->visible_ppu_control_0&16U);
    w->bg_visible=(mygames_kvm_u8)(s->visible_ppu_mask&8U);
}

void mysmb_ppu_frame_cache_prepare(const struct mysmb_ppu_state *state,
    struct mysmb_ppu_frame_workspace *workspace)
{
    mysmb_ppu_prepare_chr(state,workspace);
    mysmb_ppu_slot_prepare(state,workspace);
}
