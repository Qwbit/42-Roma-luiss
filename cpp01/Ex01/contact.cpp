/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   contact.cpp                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/06/26 15:18:28 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/07/02 16:52:01 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include <iostream>
#include <istream>
#include "contact.hpp"
#include "phonebook.hpp"

using namespace std;


void Contact::add_name(std::string c_name)
{
    name = c_name;
}

void Contact::add_surname(std::string c_surname)
{
    surname = c_surname;
}

void Contact::add_nickname(std::string c_nickname)
{
    nickname = c_nickname;
}

void Contact::add_number(std::string c_number)
{
         number = c_number;
}

void Contact::add_secret(std::string c_secret)
{
    secret = c_secret;
}

string Contact::get(int id)
{
    if(id == 0)
        return(name);
    if(id == 1)
        return(surname);
    if(id == 2)
        return(nickname);
    if(id == 3)
        return(number);
    if(id == 4)
        return(secret);
    
    return 0;
}