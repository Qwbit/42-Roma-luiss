/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.cpp                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/07/05 14:40:50 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/08/07 12:35:01 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include <string>
#include <iostream>
int main(){
    std::string str="HI THIS IS BRAIN";
    std::string *stringPTR=&str;
    std::string& stringREF=str;
    std::cout<<"String string: "<<str<<std::endl;
    std::cout<<"String address: "<<stringPTR<<std::endl;
    std::cout<<"StringPTR address: "<<stringPTR<<std::endl;
    std::cout<<"StringREF address: "<<&stringREF<<std::endl;
    std::cout<<"StringPTR string: "<<*stringPTR<<std::endl;
    std::cout<<"StringREF string: "<<stringREF<<std::endl;
    return 0;
}