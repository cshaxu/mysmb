#include "pointer.h"
#include "view_geometry.h"

static void graphics_pointer(MineApp *a,int x,int y,int buttons,int left)
{
    int center=MINE_GRAPH_WIDTH(a)/2;
    int on_face=x>=center-MINE_GRAPH_FACE_HALF && x<center+MINE_GRAPH_FACE_HALF &&
        y>=MINE_GRAPH_FACE_Y && y<MINE_GRAPH_FACE_Y+MINE_GRAPH_FACE_SIZE;
    if(a->down_face){
        if(!(buttons&1)){
            a->down_face=0;
            if(on_face){
                app_new(a,a->level);a->suppress=buttons!=0;
            }
        }
        a->buttons=buttons;a->dirty=1;return;
    }
    if(left&&on_face){
        a->down_face=1;a->buttons=buttons;a->dirty=1;return;
    }
    if(x<MINE_GRAPH_BOARD_X || y<MINE_GRAPH_BOARD_Y ||
        x>=MINE_GRAPH_BOARD_X+a->game.width*MINE_GRAPH_TILE ||
        y>=MINE_GRAPH_BOARD_Y+a->game.height*MINE_GRAPH_TILE)app_mouse(a,-1,-1,buttons);
    else app_mouse(a,(x-MINE_GRAPH_BOARD_X)/MINE_GRAPH_TILE,
        (y-MINE_GRAPH_BOARD_Y)/MINE_GRAPH_TILE,buttons);
}

static void text_pointer(MineApp *a,int col,int row,int buttons,int newleft)
{
    int left=MINE_TEXT_LEFT(a),width=MINE_TEXT_WIDTH(a);
    int center=left+width/2;
    if(a->menu){
        if(newleft){
            if(col>=left&&col<left+MINE_TEXT_MENU_WIDTH){
                if(row==2)app_new(a,a->level);
                else if(row>=3&&row<=5)app_new(a,row-3);
                else if(row==6)a->game.questions=!a->game.questions;
                else if(row==7)a->quit=1;
            }
            a->menu=0;
            a->buttons=buttons;
            app_cancel(a);
        }else a->buttons=buttons;
        return;
    }
    if(newleft&&row==0){
        if(col>=left&&col<left+7)a->menu=1;
        else if(col>=left+8&&col<left+13)a->help=1;
        if(a->menu||a->help){
            a->buttons=buttons;
            app_cancel(a);
            return;
        }
    }
    if(newleft&&row==MINE_TEXT_FACE_Y&&col>=center-1&&col<=center+1){
        app_new(a,a->level);
        return;
    }
    if(col<left+1||col>=left+width-1||
        row<MINE_TEXT_BOARD_Y||row>=MINE_TEXT_BOARD_Y+a->game.height)
        app_mouse(a,-1,-1,buttons);
    else app_mouse(a,(col-left-1)/MINE_TEXT_TILE,row-MINE_TEXT_BOARD_Y,buttons);
}

void mine_pointer_event(MineApp *a,const struct mygames_kvm_input_event *event)
{
    int buttons,left;
    if(event->coordinate_space!=MYGAMES_KVM_COORD_TEXT_CELLS &&
        event->coordinate_space!=MYGAMES_KVM_COORD_CLIENT_PIXELS)return;
    buttons=event->buttons&7;
    left=(buttons&1)&&!(a->buttons&1);
    if(a->suppress){
        app_mouse(a,-1,-1,buttons);
        return;
    }
    if(a->help){
        a->buttons=buttons;
        if(left){
            a->help=0;
            app_cancel(a);
        }
        return;
    }
    if(event->coordinate_space==MYGAMES_KVM_COORD_TEXT_CELLS)
        text_pointer(a,event->x,event->y,buttons,left);
    else
        graphics_pointer(a,event->x,event->y,buttons,left);
}
